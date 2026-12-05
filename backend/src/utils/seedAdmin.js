const User = require('../models/User');

async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL || 'admin@arpharmacy.com').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'Admin@ARPharmacy2026!';
  const name = process.env.ADMIN_NAME || 'AR Pharmacy Admin';

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
    });
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
  }
  return admin;
}

module.exports = { ensureAdminUser };
