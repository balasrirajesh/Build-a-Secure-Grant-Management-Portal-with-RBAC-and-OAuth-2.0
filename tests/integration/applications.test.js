/**
 * Integration tests — Application endpoints
 *
 * POST  /api/grants/:id/apply
 * GET   /api/grants/:id/applications
 * GET   /api/applications/:appId
 * PATCH /api/applications/:appId/status
 */

const request  = require('supertest');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcrypt');
const app      = require('../../src/app');
const { sequelize, User, Role, Grant, Application } = require('../../src/models');

/* ─── Test helpers ────────────────────────────────────────────────────────── */

const makeToken = (userId, roles) =>
  jwt.sign({ userId, roles }, process.env.JWT_SECRET, { expiresIn: '1h' });

let grantorToken, grantor2Token, granteeToken, adminToken;
let grantorId, grantor2Id, granteeId;
let sharedGrantId;

/* ─── Lifecycle ───────────────────────────────────────────────────────────── */

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const [adminRole, grantorRole, granteeRole] = await Role.bulkCreate([
    { name: 'ADMIN' },
    { name: 'GRANTOR' },
    { name: 'GRANTEE' },
  ]);

  const mkUser = async (name, email, role) => {
    const u = await User.create({
      name, email, password_hash: await bcrypt.hash('pass', 10),
    });
    await u.addRole(role);
    return u;
  };

  const admin    = await mkUser('Admin',    'admin@app.test',    adminRole);
  const grantor  = await mkUser('Grantor1', 'grantor1@app.test', grantorRole);
  const grantor2 = await mkUser('Grantor2', 'grantor2@app.test', grantorRole);
  const grantee  = await mkUser('Grantee',  'grantee@app.test',  granteeRole);

  grantorId  = grantor.id;
  grantor2Id = grantor2.id;
  granteeId  = grantee.id;

  adminToken    = makeToken(admin.id,    ['ADMIN']);
  grantorToken  = makeToken(grantorId,   ['GRANTOR']);
  grantor2Token = makeToken(grantor2Id,  ['GRANTOR']);
  granteeToken  = makeToken(granteeId,   ['GRANTEE']);

  // Create a shared grant used by most tests
  const grant = await Grant.create({
    title: 'Shared Grant', description: 'Shared for tests', amount: 5000,
    grantor_id: grantorId,
  });
  sharedGrantId = grant.id;
});

afterAll(async () => {
  await sequelize.close();
});

/* ─── POST /api/grants/:id/apply ────────────────────────────────────────── */

describe('POST /api/grants/:id/apply', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app)
      .post(`/api/grants/${sharedGrantId}/apply`)
      .send({ proposal: 'My proposal' });
    expect(res.status).toBe(401);
  });

  it('should return 403 when GRANTOR tries to apply', async () => {
    const res = await request(app)
      .post(`/api/grants/${sharedGrantId}/apply`)
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({ proposal: 'My proposal' });
    expect(res.status).toBe(403);
  });

  it('should return 400 when proposal is missing', async () => {
    // Use a separate grant so the grantee has not applied yet
    const g = await Grant.create({
      title: 'Grant for 400', description: 'd', amount: 10, grantor_id: grantorId,
    });
    const res = await request(app)
      .post(`/api/grants/${g.id}/apply`)
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({});
    expect(res.status).toBe(400);
  });

  it('should create an application as GRANTEE and return 201', async () => {
    const res = await request(app)
      .post(`/api/grants/${sharedGrantId}/apply`)
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ proposal: 'My detailed research proposal.' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('status', 'submitted');
    expect(res.body).toHaveProperty('grantee_id', granteeId);
  });

  it('should return 409 when the same GRANTEE applies twice', async () => {
    const res = await request(app)
      .post(`/api/grants/${sharedGrantId}/apply`)
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ proposal: 'Duplicate application.' });
    expect(res.status).toBe(409);
  });

  it('should return 404 for a non-existent grant', async () => {
    const res = await request(app)
      .post('/api/grants/00000000-0000-0000-0000-000000000000/apply')
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ proposal: 'Proposal for non-existent grant.' });
    expect(res.status).toBe(404);
  });
});

/* ─── GET /api/grants/:id/applications ──────────────────────────────────── */

describe('GET /api/grants/:id/applications', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app)
      .get(`/api/grants/${sharedGrantId}/applications`);
    expect(res.status).toBe(401);
  });

  it('should return 403 when GRANTEE tries to list applications', async () => {
    const res = await request(app)
      .get(`/api/grants/${sharedGrantId}/applications`)
      .set('Authorization', `Bearer ${granteeToken}`);
    expect(res.status).toBe(403);
  });

  it('should return 403 when a different GRANTOR requests the list', async () => {
    const res = await request(app)
      .get(`/api/grants/${sharedGrantId}/applications`)
      .set('Authorization', `Bearer ${grantor2Token}`);
    expect(res.status).toBe(403);
  });

  it('should return 200 with applications for the owning GRANTOR', async () => {
    const res = await request(app)
      .get(`/api/grants/${sharedGrantId}/applications`)
      .set('Authorization', `Bearer ${grantorToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

/* ─── GET /api/applications/:appId ──────────────────────────────────────── */

describe('GET /api/applications/:appId', () => {
  let appId;

  beforeAll(async () => {
    // Create a fresh grant and application for isolated testing
    const g = await Grant.create({
      title: 'Get App Grant', description: 'd', amount: 100, grantor_id: grantorId,
    });
    const a = await Application.create({
      grant_id: g.id, grantee_id: granteeId, proposal: 'Test proposal',
    });
    appId = a.id;
  });

  it('should return 401 without a token', async () => {
    const res = await request(app).get(`/api/applications/${appId}`);
    expect(res.status).toBe(401);
  });

  it('should return 200 for the submitting GRANTEE', async () => {
    const res = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${granteeToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id', appId);
  });

  it('should return 200 for the GRANTOR who owns the parent grant', async () => {
    const res = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${grantorToken}`);

    expect(res.status).toBe(200);
  });

  it('should return 200 for ADMIN', async () => {
    const res = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it('should return 403 for a GRANTOR who does not own the parent grant', async () => {
    const res = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${grantor2Token}`);

    expect(res.status).toBe(403);
  });

  it('should return 404 for a non-existent application id', async () => {
    const res = await request(app)
      .get('/api/applications/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
  });
});

/* ─── PATCH /api/applications/:appId/status ──────────────────────────────── */

describe('PATCH /api/applications/:appId/status', () => {
  let appId;

  beforeAll(async () => {
    const g = await Grant.create({
      title: 'Status Grant', description: 'd', amount: 100, grantor_id: grantorId,
    });
    const a = await Application.create({
      grant_id: g.id, grantee_id: granteeId, proposal: 'Status test proposal',
    });
    appId = a.id;
  });

  it('should return 400 when status field is missing', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({});
    expect(res.status).toBe(400);
  });

  it('should return 403 when a different GRANTOR tries to update status', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${grantor2Token}`)
      .send({ status: 'approved' });
    expect(res.status).toBe(403);
  });

  it('should return 200 when the owning GRANTOR updates the status', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}/status`)
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({ status: 'approved' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'approved');
  });
});
