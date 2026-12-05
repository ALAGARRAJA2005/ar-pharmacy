const express = require('express');
const User = require('../models/User');
const { authenticate, signToken } = require('../middleware/auth');

const router = express.Router();

// Public User Registration (Strictly creates 'user' role only)
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Never allow role escalation from public registration
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      phone: phone ? String(phone).trim() : '',
      address: address && typeof address === 'object' ? address : {},
      role: 'user',
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// User Sign In (Customer role only)
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.role !== 'user') {
      return res.status(403).json({
        message: 'Admin accounts must sign in using the restricted Admin Sign In portal.',
      });
    }

    const token = signToken(user);
    return res.json({
      message: 'Signed in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Restricted Admin Sign In (Admin role only)
router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password, adminAccessKey } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Admin email and password are required.' });
    }

    if (
      process.env.REQUIRE_ADMIN_ACCESS_KEY === 'true' &&
      process.env.ADMIN_ACCESS_KEY &&
      adminAccessKey !== process.env.ADMIN_ACCESS_KEY
    ) {
      return res.status(403).json({ message: 'Invalid Admin Access Key.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const admin = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const isMatch = await admin.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    if (admin.role !== 'admin') {
      return res.status(403).json({
        message: 'Access restricted. Only authorized administrators can log in here.',
      });
    }

    const token = signToken(admin);
    return res.json({
      message: 'Admin authenticated successfully.',
      token,
      user: admin.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Get authenticated user profile
router.get('/me', authenticate, async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

// Update authenticated user profile
router.put('/me', authenticate, async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    if (name !== undefined) {
      req.user.name = String(name).trim();
    }
    if (phone !== undefined) {
      req.user.phone = String(phone).trim();
    }
    if (address && typeof address === 'object') {
      req.user.address = {
        street: String(address.street || '').trim(),
        city: String(address.city || '').trim(),
        state: String(address.state || '').trim(),
        postalCode: String(address.postalCode || '').trim(),
        landmark: String(address.landmark || '').trim(),
      };
    }

    await req.user.save();
    return res.json({
      message: 'Profile updated successfully.',
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
