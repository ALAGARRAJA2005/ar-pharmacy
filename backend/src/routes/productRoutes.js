const express = require('express');
const Product = require('../models/Product');
const { PRODUCT_CATEGORIES } = require('../constants/orderStatus');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const router = express.Router();

function parseBoolean(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  return fallback;
}

// Browse products (Users see available products; Admin can include unavailable)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      q = '',
      category = '',
      includeUnavailable = 'false',
      page = '1',
      limit = '50',
    } = req.query;

    const isAdmin = req.user && req.user.role === 'admin';
    const filter = {};

    if (!isAdmin || includeUnavailable !== 'true') {
      filter.isAvailable = true;
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { brand: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    return res.json({
      products,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      categories: PRODUCT_CATEGORIES,
    });
  } catch (err) {
    return next(err);
  }
});

// Get single product details
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

// Admin: Create new product (supports multipart image upload to Cloudinary OR imageUrl)
router.post(
  '/',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const {
        name,
        description,
        price,
        category,
        brand,
        dosageForm,
        requiresPrescription,
        stock,
        isAvailable,
        imageUrl: bodyImageUrl,
        imagePublicId: bodyPublicId,
      } = req.body;

      let imageUrl = bodyImageUrl ? String(bodyImageUrl).trim() : '';
      let imagePublicId = bodyPublicId ? String(bodyPublicId).trim() : '';

      if (req.file) {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'ar-pharmacy/products',
          { mimeType: req.file.mimetype, baseUrl }
        );
        imageUrl = uploaded.imageUrl;
        imagePublicId = uploaded.imagePublicId;
      }

      if (!imageUrl) {
        return res.status(400).json({
          message: 'Product image is required. Upload an image file or provide an imageUrl.',
        });
      }

      const product = await Product.create({
        name,
        description,
        price: Number(price),
        category: category || 'Medicines',
        brand: brand || 'AR Pharmacy',
        dosageForm: dosageForm || 'Standard Pack',
        requiresPrescription: parseBoolean(requiresPrescription, false),
        stock: Number(stock ?? 0),
        isAvailable: parseBoolean(isAvailable, true),
        imageUrl,
        imagePublicId,
      });

      return res.status(201).json({
        message: 'Product added successfully.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Edit product details, prices, descriptions, stock, availability, or image
router.put(
  '/:id',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      const {
        name,
        description,
        price,
        category,
        brand,
        dosageForm,
        requiresPrescription,
        stock,
        isAvailable,
        imageUrl: bodyImageUrl,
        imagePublicId: bodyPublicId,
      } = req.body;

      if (name !== undefined) product.name = name;
      if (description !== undefined) product.description = description;
      if (price !== undefined) product.price = Number(price);
      if (category !== undefined) product.category = category;
      if (brand !== undefined) product.brand = brand;
      if (dosageForm !== undefined) product.dosageForm = dosageForm;
      if (requiresPrescription !== undefined) {
        product.requiresPrescription = parseBoolean(
          requiresPrescription,
          product.requiresPrescription
        );
      }
      if (stock !== undefined) product.stock = Number(stock);
      if (isAvailable !== undefined) {
        product.isAvailable = parseBoolean(isAvailable, product.isAvailable);
      }

      if (req.file) {
        const oldPublicId = product.imagePublicId;
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'ar-pharmacy/products',
          { mimeType: req.file.mimetype, baseUrl }
        );
        product.imageUrl = uploaded.imageUrl;
        product.imagePublicId = uploaded.imagePublicId;
        if (oldPublicId) {
          await deleteFromCloudinary(oldPublicId);
        }
      } else if (bodyImageUrl) {
        product.imageUrl = String(bodyImageUrl).trim();
        if (bodyPublicId !== undefined) {
          product.imagePublicId = String(bodyPublicId).trim();
        }
      }

      await product.save();
      return res.json({
        message: 'Product updated successfully.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Quick availability & stock management
router.patch(
  '/:id/availability',
  authenticate,
  requireRole('admin'),
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      if (req.body.isAvailable !== undefined) {
        product.isAvailable = parseBoolean(req.body.isAvailable, product.isAvailable);
      }
      if (req.body.stock !== undefined) {
        const nextStock = Number(req.body.stock);
        if (Number.isNaN(nextStock) || nextStock < 0) {
          return res.status(400).json({ message: 'Stock must be a non-negative number.' });
        }
        product.stock = nextStock;
      }

      await product.save();
      return res.json({
        message: 'Product availability updated.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Delete product
router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (product.imagePublicId) {
      await deleteFromCloudinary(product.imagePublicId);
    }
    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
