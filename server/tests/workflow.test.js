const request = require('supertest');
const h = require('./helpers');

let alice; let bob; let invId;
beforeAll(h.setup);
afterAll(h.teardown);
beforeEach(async () => {
  await h.clear();
  alice = await h.registerUser();                        // Admin
  bob = await h.registerUser('Bob', 'bob@example.com');  // Member
  const res = await request(h.app).post('/api/investigations').set(h.auth(bob.token)).send(h.investigationPayload());
  invId = res.body.data._id;
});

const api = (method, url, token, body) => {
  const r = request(h.app)[method](url).set(h.auth(token));
  return body ? r.send(body) : r;
};
const addEvidence = (token = bob.token, over = {}) =>
  api('post', `/api/investigations/${invId}/evidence`, token, { title: 'Stack trace', type: 'Log', description: 'NullPointerException at ...', ...over });
const addHypothesis = (token = bob.token, over = {}) =>
  api('post', `/api/investigations/${invId}/hypotheses`, token, { title: 'Connection pool exhausted', explanation: 'Pool size too small', ...over });
const status = (next, token = bob.token) => api('put', `/api/investigations/${invId}`, token, { status: next });

describe('Evidence', () => {
  it('adds, lists, edits and deletes evidence', async () => {
    const created = await addEvidence();
    expect(created.status).toBe(201);
    expect(created.body.data.addedBy.name).toBe('Bob');

    const list = await api('get', `/api/investigations/${invId}/evidence`, bob.token);
    expect(list.body.data).toHaveLength(1);

    const edited = await api('put', `/api/evidence/${created.body.data._id}`, bob.token, { title: 'Updated title' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.title).toBe('Updated title');

    const del = await api('delete', `/api/evidence/${created.body.data._id}`, bob.token);
    expect(del.status).toBe(200);
    expect((await api('get', `/api/investigations/${invId}/evidence`, bob.token)).body.data).toHaveLength(0);
  });

  it('validates input: missing fields, bad type, bad URL, bad ids', async () => {
    expect((await addEvidence(bob.token, { title: '' })).status).toBe(400);
    expect((await addEvidence(bob.token, { type: 'Rumour' })).status).toBe(400);
    expect((await addEvidence(bob.token, { type: 'Screenshot URL', screenshotUrl: 'not a url' })).status).toBe(400);
    expect((await addEvidence(bob.token, { type: 'Screenshot URL', screenshotUrl: 'https://img.example.com/a.png' })).status).toBe(201);
    expect((await api('put', '/api/evidence/xyz', bob.token, { title: 'a' })).status).toBe(400);
    expect((await api('delete', '/api/evidence/64b7f0f0f0f0f0f0f0f0f0f0', bob.token)).status).toBe(404);
  });

  it('only the author, an investigation manager, or an admin can change evidence', async () => {
    const carol = await h.registerUser('Carol', 'carol@example.com');
    const ev = await addEvidence(carol.token); // Carol is neither creator nor assignee
    expect((await api('delete', `/api/evidence/${ev.body.data._id}`, carol.token)).status).toBe(200);
    const ev2 = await addEvidence(alice.token);
    const dave = await h.registerUser('Dave', 'dave@example.com');
    expect((await api('put', `/api/evidence/${ev2.body.data._id}`, dave.token, { title: 'x' })).status).toBe(403);
    expect((await api('put', `/api/evidence/${ev2.body.data._id}`, bob.token, { title: 'ok' })).status).toBe(200); // Bob created the investigation
  });

  it('writes evidence activity to the timeline', async () => {
    const ev = await addEvidence();
    await api('delete', `/api/evidence/${ev.body.data._id}`, bob.token);
    const tl = await api('get', `/api/investigations/${invId}/timeline`, bob.token);
    const actions = tl.body.data.map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['Evidence added', 'Evidence removed']));
  });
});

describe('Hypotheses', () => {
  it('creates a hypothesis and links evidence', async () => {
    const ev = await addEvidence();
    const hyp = await addHypothesis(bob.token, { linkedEvidence: [ev.body.data._id] });
    expect(hyp.status).toBe(201);
    expect(hyp.body.data.linkedEvidence[0].title).toBe('Stack trace');
    expect(hyp.body.data.status).toBe('Proposed');
  });

  it('can link evidence later with PUT and removing evidence unlinks it', async () => {
    const ev = await addEvidence();
    const hyp = await addHypothesis();
    const upd = await api('put', `/api/hypotheses/${hyp.body.data._id}`, bob.token, { linkedEvidence: [ev.body.data._id] });
    expect(upd.body.data.linkedEvidence).toHaveLength(1);
    await api('delete', `/api/evidence/${ev.body.data._id}`, bob.token);
    const list = await api('get', `/api/investigations/${invId}/hypotheses`, bob.token);
    expect(list.body.data[0].linkedEvidence).toHaveLength(0);
  });

  it('rejects evidence from a different investigation', async () => {
    const other = await request(h.app).post('/api/investigations').set(h.auth(bob.token)).send(h.investigationPayload({ title: 'Other' }));
    const foreign = await api('post', `/api/investigations/${other.body.data._id}/evidence`, bob.token, { title: 'x', type: 'Log', description: 'y' });
    const res = await addHypothesis(bob.token, { linkedEvidence: [foreign.body.data._id] });
    expect(res.status).toBe(400);
  });

  it('confirms and rejects hypotheses; only ONE can be the root cause', async () => {
    const h1 = (await addHypothesis()).body.data;
    const h2 = (await addHypothesis(bob.token, { title: 'Bad deploy' })).body.data;
    const confirm1 = await api('put', `/api/hypotheses/${h1._id}`, bob.token, { status: 'Confirmed' });
    expect(confirm1.status).toBe(200);
    const inv = await api('get', `/api/investigations/${invId}`, bob.token);
    expect(inv.body.data.confirmedRootCause._id).toBe(h1._id);

    const confirm2 = await api('put', `/api/hypotheses/${h2._id}`, bob.token, { status: 'Confirmed' });
    expect(confirm2.status).toBe(409);
    expect((await api('put', `/api/hypotheses/${h2._id}`, bob.token, { status: 'Rejected' })).status).toBe(200);

    const tl = await api('get', `/api/investigations/${invId}/timeline`, bob.token);
    expect(tl.body.data.map((a) => a.action)).toEqual(expect.arrayContaining(['Root cause confirmed', 'Hypothesis status changed']));
  });

  it('cannot create an already-confirmed hypothesis; invalid status is 400', async () => {
    expect((await addHypothesis(bob.token, { status: 'Confirmed' })).status).toBe(400);
    expect((await addHypothesis(bob.token, { status: 'Maybe' })).status).toBe(400);
  });
});

describe('Lifecycle, resolution and verification', () => {
  const resolution = (over = {}) => ({
    rootCause: 'Pool exhausted', correctiveAction: 'Raised pool size to 50',
    resolutionDescription: 'Config change deployed', ...over,
  });

  it('enforces the full workflow with meaningful errors', async () => {
    // Draft cannot skip ahead
    let r = await status('Resolved');
    expect(r.status).toBe(409);
    expect(r.body.message).toMatch(/Invalid transition/);

    expect((await status('Investigating')).status).toBe(200);

    // needs a confirmed hypothesis
    r = await status('Root Cause Identified');
    expect(r.status).toBe(422);
    expect(r.body.message).toMatch(/confirmed hypothesis/);

    const hyp = (await addHypothesis()).body.data;
    await api('put', `/api/hypotheses/${hyp._id}`, bob.token, { status: 'Confirmed' });
    expect((await status('Root Cause Identified')).status).toBe(200);

    // needs a resolution
    r = await status('Resolved');
    expect(r.status).toBe(422);
    expect(r.body.message).toMatch(/resolution record/);

    const rec = await api('post', `/api/investigations/${invId}/resolution`, bob.token, resolution());
    expect(rec.status).toBe(201);
    expect((await status('Resolved')).status).toBe(200);

    // needs verification before closing
    r = await status('Closed');
    expect(r.status).toBe(422);
    expect(r.body.message).toMatch(/Verification/);

    await api('post', `/api/investigations/${invId}/resolution`, bob.token,
      resolution({ verificationSteps: 'Ran load test, no 500s', verificationOutcome: 'Passed' }));
    expect((await status('Closed')).status).toBe(200);

    const res = await api('get', `/api/investigations/${invId}/resolution`, bob.token);
    expect(res.body.data.verificationOutcome).toBe('Passed');
    expect(res.body.data.resolvedBy.name).toBe('Bob');

    // closed is read-only
    expect((await addEvidence()).status).toBe(409);
    expect((await api('put', `/api/investigations/${invId}`, bob.token, { title: 'nope' })).status).toBe(409);

    const tl = await api('get', `/api/investigations/${invId}/timeline`, bob.token);
    const actions = tl.body.data.map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['Resolution recorded', 'Investigation closed', 'Status changed']));
    // newest first
    expect(actions[0]).toBe('Investigation closed');
  });

  it('refuses a resolution before the root cause is identified', async () => {
    const r = await api('post', `/api/investigations/${invId}/resolution`, bob.token, resolution());
    expect(r.status).toBe(422);
  });

  it('validates resolution fields', async () => {
    const r = await api('post', `/api/investigations/${invId}/resolution`, bob.token, { rootCause: '' });
    expect(r.status).toBe(400);
  });

  it('refuses to close when verification failed', async () => {
    await status('Investigating');
    const hyp = (await addHypothesis()).body.data;
    await api('put', `/api/hypotheses/${hyp._id}`, bob.token, { status: 'Confirmed' });
    await status('Root Cause Identified');
    await api('post', `/api/investigations/${invId}/resolution`, bob.token, resolution({ verificationSteps: 'retest', verificationOutcome: 'Failed' }));
    await status('Resolved');
    expect((await status('Closed')).status).toBe(422);
  });

  it('steps back to Investigating if the confirmed root cause is withdrawn', async () => {
    await status('Investigating');
    const hyp = (await addHypothesis()).body.data;
    await api('put', `/api/hypotheses/${hyp._id}`, bob.token, { status: 'Confirmed' });
    await status('Root Cause Identified');
    await api('put', `/api/hypotheses/${hyp._id}`, bob.token, { status: 'Rejected' });
    const inv = await api('get', `/api/investigations/${invId}`, bob.token);
    expect(inv.body.data.status).toBe('Investigating');
    expect(inv.body.data.confirmedRootCause).toBeNull();
  });
});

describe('Dashboard and analytics', () => {
  it('returns real aggregated stats', async () => {
    await request(h.app).post('/api/investigations').set(h.auth(bob.token)).send(h.investigationPayload({ priority: 'Low', category: 'Network' }));
    await status('Investigating');

    const d = await api('get', '/api/dashboard/stats', bob.token);
    expect(d.status).toBe(200);
    expect(d.body.data).toMatchObject({ total: 2, open: 2, underInvestigation: 1, resolved: 0, critical: 1 });
    expect(d.body.data.statusDistribution.find((s) => s.name === 'Draft').count).toBe(1);
    expect(d.body.data.recentActivity.length).toBeGreaterThan(0);
    expect(d.body.data.recentActivity[0].performedBy.name).toBe('Bob');

    const a = await api('get', '/api/analytics', bob.token);
    expect(a.status).toBe(200);
    expect(a.body.data.byCategory.find((c) => c.name === 'Network').count).toBe(1);
    expect(a.body.data.byPriority.find((c) => c.name === 'Critical').count).toBe(1);
    expect(a.body.data.monthly).toHaveLength(12);
    expect(a.body.data.monthly[11].count).toBe(2);
  });

  it('requires authentication', async () => {
    expect((await request(h.app).get('/api/dashboard/stats')).status).toBe(401);
    expect((await request(h.app).get('/api/analytics')).status).toBe(401);
  });
});
