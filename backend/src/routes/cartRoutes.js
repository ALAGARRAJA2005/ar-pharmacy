const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

async function getFormattedCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Remove orphaned references if a product was deleted
  const validItems = cart.items.filter((item) => Boolean(item.product));
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({ product: i.product._id, quantity: i.quantity }));
    await cart.save();
    await cart.populate('items.product');
  }

  const items = cart.items.map((item) => {
    const prod = item.product;
    const lineTotal = Number((prod.price * item.quantity).toFixed(2));
    return {
      product: prod,
      quantity: item.quantity,
      lineTotal,
    };
  });

  const subtotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: cart._id,
    items,
    subtotal,
    totalItems,
  };
}

// All cart routes are for customer ('user') accounts
router.use(authenticate, requireRole('user'));

router.get('/', async (req, res, next) => {
  try {
    const cart = await getFormattedCart(req.user._id);
    return res.json({ cart });
  } catch (err) {
    return next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = parseInt(quantity, 10);
    if (!productId || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Valid productId and quantity (>= 1) are required.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (!product.isAvailable || product.stock <= 0) {
      return res.status(400).json({ message: 'This product is currently out of stock or unavailable.' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );
    const nextQty =
      existingIndex > -1 ? cart.items[existingIndex].quantity + qty : qty;

    if (nextQty > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} unit(s) available in stock for ${product.name}.`,
      });
    }

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity = nextQty;
    } else {
      cart.items.push({ product: product._id, quantity: qty });
    }

    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.status(200).json({
      message: 'Cart updated.',
      cart: formatted,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/items/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const qty = parseInt(req.body.quantity, 10);

    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Valid quantity is required.' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart is empty.' });
    }

    const idx = cart.items.findIndex((i) => i.product.toString() === productId);
    if (idx === -1) {
      return res.status(404).json({ message: 'Item not found in cart.' });
    }

    if (qty <= 0) {
      cart.items.splice(idx, 1);
      await cart.save();
      const formatted = await getFormattedCart(req.user._id);
      return res.json({ message: 'Item removed from cart.', cart: formatted });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isAvailable) {
      return res.status(400).json({ message: 'Product is no longer available.' });
    }
    if (qty > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} unit(s) available for ${product.name}.`,
      });
    }

    cart.items[idx].quantity = qty;
    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Quantity updated.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      const formatted = await getFormattedCart(req.user._id);
      return res.json({ message: 'Cart is empty.', cart: formatted });
    }

    cart.items = cart.items.filter(
      (i) => i.product.toString() !== req.params.productId
    );
    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Item removed from cart.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Cart cleared.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
