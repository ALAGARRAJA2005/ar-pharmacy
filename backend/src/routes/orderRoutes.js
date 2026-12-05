const express = require('express');
const crypto = require('crypto');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ARP-${datePart}-${randomPart}`;
}

function emitOrderEvent(req, eventName, order) {
  const io = req.app.get('io');
  if (!io) return;
  const userId = order.user?._id ? order.user._id.toString() : order.user.toString();
  io.to('admin').emit(eventName, { order });
  io.to(`user:${userId}`).emit(eventName, { order });
}

// Place order (User only, Cash on Delivery ONLY)
router.post('/', authenticate, requireRole('user'), async (req, res, next) => {
  const decremented = [];

  try {
    const { paymentMethod = 'COD', shippingAddress } = req.body;

    if (String(paymentMethod).toUpperCase() !== 'COD') {
      return res.status(400).json({
        message: 'Cash on Delivery (COD) is the only available payment method.',
      });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      return res.status(400).json({
        message:
          'Complete shipping address is required (fullName, phone, street, city, state, postalCode).',
      });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your shopping cart is empty.' });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const cartItem of cart.items) {
      const prod = cartItem.product;
      if (!prod) {
        throw Object.assign(new Error('One of the products in your cart no longer exists.'), {
          statusCode: 400,
        });
      }

      const updated = await Product.findOneAndUpdate(
        {
          _id: prod._id,
          isAvailable: true,
          stock: { $gte: cartItem.quantity },
        },
        { $inc: { stock: -cartItem.quantity } },
        { new: true }
      );

      if (!updated) {
        throw Object.assign(
          new Error(
            `Insufficient stock or unavailable product: ${prod.name}. Please review your cart.`
          ),
          { statusCode: 400 }
        );
      }

      decremented.push({ productId: prod._id, quantity: cartItem.quantity });

      orderItems.push({
        product: prod._id,
        name: prod.name,
        price: prod.price,
        imageUrl: prod.imageUrl,
        quantity: cartItem.quantity,
      });

      totalAmount += prod.price * cartItem.quantity;
    }

    totalAmount = Number(totalAmount.toFixed(2));

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      totalAmount,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        postalCode: String(shippingAddress.postalCode).trim(),
        notes: shippingAddress.notes ? String(shippingAddress.notes).trim() : '',
      },
      status: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Order placed via Cash on Delivery (COD).',
          updatedBy: req.user._id,
          timestamp: new Date(),
        },
      ],
    });

    cart.items = [];
    await cart.save();

    const populatedOrder = await Order.findById(order._id).populate(
      'user',
      'name email phone'
    );

    emitOrderEvent(req, 'order:created', populatedOrder || order);

    return res.status(201).json({
      message: 'Order placed successfully with Cash on Delivery.',
      order: populatedOrder || order,
    });
  } catch (err) {
    // Roll back stock decrements if anything failed partway through
    for (const entry of decremented) {
      await Product.findByIdAndUpdate(entry.productId, {
        $inc: { stock: entry.quantity },
      }).catch(() => {});
    }
    return next(err);
  }
});

// Get logged-in user's orders
router.get('/my', authenticate, requireRole('user'), async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

// Get single order (owner user OR admin)
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const isOwner = order.user._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied for this order.' });
    }

    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// Customer cancel order (allowed while Order Placed or Order Confirmed)
router.patch('/:id/cancel', authenticate, requireRole('user'), async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied for this order.' });
    }

    if (!['Order Placed', 'Order Confirmed'].includes(order.status)) {
      return res.status(400).json({
        message: `Order cannot be cancelled once it is "${order.status}".`,
      });
    }

    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    order.status = 'Cancelled';
    order.paymentStatus = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: req.body.reason
        ? `Cancelled by customer: ${String(req.body.reason).trim()}`
        : 'Cancelled by customer.',
      updatedBy: req.user._id,
      timestamp: new Date(),
    });

    await order.save();
    emitOrderEvent(req, 'order:updated', order);

    return res.json({
      message: 'Order cancelled and stock restored.',
      order,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
