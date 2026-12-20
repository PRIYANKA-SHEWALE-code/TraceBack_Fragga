const request = require('supertest');
const h = require('./helpers');

let alice; let bob;
beforeAll(h.setup);
afterAll(h.teardown);
beforeEach(async () => {
  await h.clear();
  alice = await h.registerUser();               // Admin
  bob = await h.registerUser('Bob', 'bob@example.com'); // Member
});

const create = (token, over) =>
  request(h.app).post('/api/investigations').set(h.auth(token)).send(h.investigationPayload(over));

describe('Investigation CRUD', () => {
  it('creates an investigation as Draft and records creator + activity', async () => {
    const res = await create(bob.token);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Draft');
    expect(res.body.data.createdBy.email).toBe('bob@example.com');
    expect(res.body.data.caseId).toMatch(/^TB-/);
    const tl = await request(h.app).get(`/api/investigations/${res.body.data._id}/timeline`).set(h.auth(bob.token));
    expect(tl.body.data[0].action).toBe('Investigation created');
    expect(tl.body.data[0].performedBy.name).toBe('Bob');
  });

  it('ignores a client supplied status on create', async () => {
    const res = await create(bob.token, { status: 'Closed' });
    expect(res.body.data.status).toBe('Draft');
  });

  it('validates required fields and enums', async () => {
    const missing = await request(h.app).post('/api/investigations').set(h.auth(bob.token)).send({ title: 'x' });
    expect(missing.status).toBe(400);
    const badEnum = await create(bob.token, { priority: 'Urgent!!' });
    expect(badEnum.status).toBe(400);
  });

  it('views one investigation; 400 for bad id, 404 for unknown id', async () => {
    const { body } = await create(bob.token);
    expect((await request(h.app).get(`/api/investigations/${body.data._id}`).set(h.auth(bob.token))).status).toBe(200);
    expect((await request(h.app).get('/api/investigations/not-an-id').set(h.auth(bob.token))).status).toBe(400);
    expect((await request(h.app).get('/api/investigations/64b7f0f0f0f0f0f0f0f0f0f0').set(h.auth(bob.token))).status).toBe(404);
  });

  it('updates an investigation and logs it', async () => {
    const { body } = await create(bob.token);
    const res = await request(h.app).put(`/api/investigations/${body.data._id}`).set(h.auth(bob.token)).send({ title: 'New title', priority: 'Low' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New title');
    const tl = await request(h.app).get(`/api/investigations/${body.data._id}/timeline`).set(h.auth(bob.token));
    expect(tl.body.data.map((a) => a.action)).toContain('Investigation updated');
  });

  it('only creator/assignee/admin may update; only creator/admin may delete', async () => {
    const { body } = await create(alice.token); // Alice (admin) creates
    const id = body.data._id;
    expect((await request(h.app).put(`/api/investigations/${id}`).set(h.auth(bob.token)).send({ title: 'hack' })).status).toBe(403);
    expect((await request(h.app).delete(`/api/investigations/${id}`).set(h.auth(bob.token))).status).toBe(403);
    const mine = await create(bob.token);
    // Admin may delete someone else's
    expect((await request(h.app).delete(`/api/investigations/${mine.body.data._id}`).set(h.auth(alice.token))).status).toBe(200);
  });

  it('deletes an investigation and cascades its evidence', async () => {
    const { body } = await create(bob.token);
    const id = body.data._id;
    await request(h.app).post(`/api/investigations/${id}/evidence`).set(h.auth(bob.token))
      .send({ title: 'log', type: 'Log', description: 'stack trace' });
    expect((await request(h.app).delete(`/api/investigations/${id}`).set(h.auth(bob.token))).status).toBe(200);
    expect((await request(h.app).get(`/api/investigations/${id}`).set(h.auth(bob.token))).status).toBe(404);
    const Evidence = require('../models/Evidence');
    expect(await Evidence.countDocuments({ investigationId: id })).toBe(0);
  });

  it('supports search, filters, sorting and pagination', async () => {
    await create(bob.token, { title: 'Alpha crash', priority: 'Low', category: 'Application Crash' });
    await create(bob.token, { title: 'Beta DB slow', priority: 'High', category: 'Database Error' });
    await create(bob.token, { title: 'Gamma timeout', priority: 'High', category: 'Network' });
    const get = (qs) => request(h.app).get(`/api/investigations?${qs}`).set(h.auth(bob.token));

    expect((await get('search=beta')).body.data).toHaveLength(1);
    expect((await get('priority=High')).body.pagination.total).toBe(2);
    expect((await get('category=Network')).body.data[0].title).toBe('Gamma timeout');
    expect((await get('sort=title:asc')).body.data[0].title).toBe('Alpha crash');
    const p = await get('limit=2&page=2&sort=title:asc');
    expect(p.body.data).toHaveLength(1);
    expect(p.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, pages: 2 });
    expect((await get('status=Nope')).status).toBe(400);
    // regex special characters in search must not crash
    expect((await get('search=' + encodeURIComponent('(['))).status).toBe(200);
  });
});
