const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const connectDB = require('../config/db');

exports.app = app;
exports.setup = async () => { await connectDB(); await mongoose.connection.dropDatabase(); };
exports.teardown = async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); };
exports.clear = async () => {
  const cols = await mongoose.connection.db.collections();
  await Promise.all(cols.map((c) => c.deleteMany({})));
};

// Registers a user and returns { token, user } (first user in an empty DB is Admin).
exports.registerUser = async (name = 'Alice', email = 'alice@example.com') => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rdX' });
  return res.body.data;
};
exports.auth = (token) => ({ Authorization: `Bearer ${token}` });

exports.investigationPayload = (over = {}) => ({
  title: 'Checkout API returns 500',
  description: 'Intermittent 500s on checkout after deploy',
  category: 'API Failure',
  severity: 'High',
  priority: 'Critical',
  environment: 'Production',
  affectedService: 'checkout-service',
  symptoms: 'HTTP 500 for ~5% of requests',
  expectedBehaviour: 'Checkout succeeds',
  actualBehaviour: 'Checkout fails with 500',
  ...over,
});
