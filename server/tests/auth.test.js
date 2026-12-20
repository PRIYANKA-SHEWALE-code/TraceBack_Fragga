const request = require('supertest');
const h = require('./helpers');

beforeAll(h.setup);
afterAll(h.teardown);
beforeEach(h.clear);

describe('Authentication', () => {
  it('registers a user, hashes the password, and first user is Admin', async () => {
    const res = await request(h.app).post('/api/auth/register').send({ name: 'Alice', email: 'Alice@Example.com', password: 'Passw0rdX' });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.role).toBe('Admin');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const User = require('../models/User');
    const stored = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe('Passw0rdX');
  });

  it('second user is a Member', async () => {
    await h.registerUser();
    const bob = await h.registerUser('Bob', 'bob@example.com');
    expect(bob.user.role).toBe('Member');
  });

  it('rejects duplicate email with 409', async () => {
    await h.registerUser();
    const res = await request(h.app).post('/api/auth/register').send({ name: 'A2', email: 'alice@example.com', password: 'Passw0rdX' });
    expect(res.status).toBe(409);
  });

  it('rejects weak password and bad email with 400', async () => {
    const weak = await request(h.app).post('/api/auth/register').send({ name: 'X', email: 'x@example.com', password: 'short' });
    expect(weak.status).toBe(400);
    expect(weak.body.details.length).toBeGreaterThan(0);
    const bad = await request(h.app).post('/api/auth/register').send({ name: 'X', email: 'nope', password: 'Passw0rdX' });
    expect(bad.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    await h.registerUser();
    const res = await request(h.app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'Passw0rdX' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  it('rejects invalid login with 401', async () => {
    await h.registerUser();
    const wrongPw = await request(h.app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'WrongPass1' });
    const unknown = await request(h.app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Passw0rdX' });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body.message).toBe(wrongPw.body.message);
  });

  it('protects routes: no token / bad token -> 401, valid token -> 200', async () => {
    const { token } = await h.registerUser();
    expect((await request(h.app).get('/api/auth/me')).status).toBe(401);
    expect((await request(h.app).get('/api/investigations')).status).toBe(401);
    expect((await request(h.app).get('/api/auth/me').set(h.auth('garbage'))).status).toBe(401);
    const ok = await request(h.app).get('/api/auth/me').set(h.auth(token));
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.email).toBe('alice@example.com');
  });
});
