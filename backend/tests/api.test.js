const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_ar_pharmacy_unit_tests_12345';
process.env.ADMIN_EMAIL = 'admin@arpharmacy.com';
process.env.ADMIN_PASSWORD = 'AdminPassword123!';
process.env.ADMIN_NAME = 'Test Admin';

const { createApp } = require('../src/app');
const { ensureAdminUser } = require('../src/utils/seedAdmin');

let mongoServer;
let app;
let adminToken;
let userToken;
let secondUserToken;
let productId;
let orderId;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  await ensureAdminUser();
  app = createApp();
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test('Health check responds with ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('Auth & RBAC: Public registration always creates user role even if admin is requested', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password123!',
    role: 'admin',
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
  assert.ok(res.body.token);
  userToken = res.body.token;

  const second = await request(app).post('/api/auth/register').send({
    name: 'John Smith',
    email: 'john@example.com',
    password: 'Password123!',
  });
  assert.equal(second.status, 201);
  secondUserToken = second.body.token;
});

test('Auth & RBAC: Restricted admin login separation', async () => {
  // User trying admin login must be rejected with 403
  const userOnAdmin = await request(app).post('/api/auth/admin/login').send({
    email: 'jane@example.com',
    password: 'Password123!',
  });
  assert.equal(userOnAdmin.status, 403);

  // Admin trying user login must be rejected with 403
  const adminOnUser = await request(app).post('/api/auth/login').send({
    email: 'admin@arpharmacy.com',
    password: 'AdminPassword123!',
  });
  assert.equal(adminOnUser.status, 403);

  // Admin on admin login succeeds
  const adminLogin = await request(app).post('/api/auth/admin/login').send({
    email: 'admin@arpharmacy.com',
    password: 'AdminPassword123!',
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');
  adminToken = adminLogin.body.token;

  // User on user login succeeds
  const userLogin = await request(app).post('/api/auth/login').send({
    email: 'jane@example.com',
    password: 'Password123!',
  });
  assert.equal(userLogin.status, 200);
  assert.equal(userLogin.body.user.role, 'user');
});

test('RBAC: Customer cannot access Admin product or order endpoints', async () => {
  const createAttempt = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      name: 'Unauthorized Med',
      description: 'Should fail',
      price: 10,
      stock: 5,
      imageUrl: 'https://example.com/test.jpg',
    });
  assert.equal(createAttempt.status, 403);

  const adminOrdersAttempt = await request(app)
    .get('/api/admin/orders')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(adminOrdersAttempt.status, 403);
});

test('Admin Product CRUD & Availability Management', async () => {
  const created = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Vitamin C 1000mg',
      description: 'Immune support effervescent tablets',
      price: 12.5,
      category: 'Vitamins & Supplements',
      brand: 'VitalLeaf',
      dosageForm: '20 Tablets',
      stock: 10,
      isAvailable: true,
      imageUrl: 'https://example.com/vitc.jpg',
    });

  assert.equal(created.status, 201);
  productId = created.body.product._id;
  assert.equal(created.body.product.stock, 10);

  // Edit price and description
  const updated = await request(app)
    .put(`/api/products/${productId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      price: 14.0,
      description: 'Updated immune support effervescent tablets',
    });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.product.price, 14);

  // Toggle unavailable -> hidden from regular browse
  const toggleOff = await request(app)
    .patch(`/api/products/${productId}/availability`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isAvailable: false });
  assert.equal(toggleOff.status, 200);

  const userBrowseHidden = await request(app).get('/api/products');
  assert.equal(userBrowseHidden.status, 200);
  assert.equal(userBrowseHidden.body.products.length, 0);

  // Toggle back available
  const toggleOn = await request(app)
    .patch(`/api/products/${productId}/availability`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isAvailable: true, stock: 10 });
  assert.equal(toggleOn.status, 200);

  const userBrowseVisible = await request(app).get('/api/products');
  assert.equal(userBrowseVisible.body.products.length, 1);

  // Multipart image upload fallback when Cloudinary is not configured
  const multipartCreated = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .field('name', 'First Aid Tape')
    .field('description', 'Hypoallergenic surgical tape')
    .field('price', '5.5')
    .field('stock', '25')
    .field('category', 'First Aid')
    .attach('image', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), {
      filename: 'tape.jpg',
      contentType: 'image/jpeg',
    });

  assert.equal(multipartCreated.status, 201);
  assert.ok(multipartCreated.body.product.imageUrl.includes('/uploads/products/'));
  // Clean up test product & local file
  const cleanup = await request(app)
    .delete(`/api/products/${multipartCreated.body.product._id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(cleanup.status, 200);
});

test('User Cart operations and stock enforcement', async () => {
  // Exceeding stock fails
  const overStock = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ productId, quantity: 15 });
  assert.equal(overStock.status, 400);

  // Valid add
  const added = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ productId, quantity: 3 });
  assert.equal(added.status, 200);
  assert.equal(added.body.cart.totalItems, 3);
  assert.equal(added.body.cart.subtotal, 42);

  // Update quantity
  const qtyUpdate = await request(app)
    .put(`/api/cart/items/${productId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 2 });
  assert.equal(qtyUpdate.status, 200);
  assert.equal(qtyUpdate.body.cart.totalItems, 2);
  assert.equal(qtyUpdate.body.cart.subtotal, 28);
});

test('COD-only Checkout, Stock Decrement, and Order Tracking Lifecycle', async () => {
  const address = {
    fullName: 'Jane Doe',
    phone: '+15551234567',
    street: '123 Health Ave',
    city: 'Austin',
    state: 'TX',
    postalCode: '78701',
    notes: 'Ring doorbell twice',
  };

  // Reject non-COD payment method
  const nonCod = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ paymentMethod: 'CARD', shippingAddress: address });
  assert.equal(nonCod.status, 400);

  // Place valid COD order
  const placed = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ paymentMethod: 'COD', shippingAddress: address });
  assert.equal(placed.status, 201);
  assert.equal(placed.body.order.paymentMethod, 'COD');
  assert.equal(placed.body.order.status, 'Order Placed');
  assert.equal(placed.body.order.totalAmount, 28);
  orderId = placed.body.order._id;

  // Verify stock decremented from 10 -> 8
  const prodRes = await request(app).get(`/api/products/${productId}`);
  assert.equal(prodRes.body.product.stock, 8);

  // Verify cart cleared
  const cartRes = await request(app)
    .get('/api/cart')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(cartRes.body.cart.items.length, 0);

  // Second user cannot view Jane's order
  const forbiddenOrder = await request(app)
    .get(`/api/orders/${orderId}`)
    .set('Authorization', `Bearer ${secondUserToken}`);
  assert.equal(forbiddenOrder.status, 403);

  // Admin advances order through all delivery statuses
  const statuses = [
    'Order Confirmed',
    'Preparing / Processing',
    'Ready for Delivery',
    'Out for Delivery',
    'Delivered',
  ];

  for (const nextStatus of statuses) {
    const upd = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: nextStatus, note: `Moved to ${nextStatus}` });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.order.status, nextStatus);
  }

  const finalOrder = await request(app)
    .get(`/api/orders/${orderId}`)
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(finalOrder.status, 200);
  assert.equal(finalOrder.body.order.status, 'Delivered');
  assert.equal(finalOrder.body.order.paymentStatus, 'Collected');
  assert.equal(finalOrder.body.order.statusHistory.length, 6);
});

test('Order Cancellation restores stock', async () => {
  await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ productId, quantity: 2 });

  const placed = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      paymentMethod: 'COD',
      shippingAddress: {
        fullName: 'Jane Doe',
        phone: '+15551234567',
        street: '123 Health Ave',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
      },
    });
  assert.equal(placed.status, 201);
  const cancelOrderId = placed.body.order._id;

  // Stock should be 6 now
  let prod = await request(app).get(`/api/products/${productId}`);
  assert.equal(prod.body.product.stock, 6);

  // Admin cancels order
  const cancelled = await request(app)
    .patch(`/api/admin/orders/${cancelOrderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Cancelled', note: 'Customer requested cancellation' });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.order.status, 'Cancelled');
  assert.equal(cancelled.body.order.paymentStatus, 'Cancelled');

  // Stock restored back to 8
  prod = await request(app).get(`/api/products/${productId}`);
  assert.equal(prod.body.product.stock, 8);
});
