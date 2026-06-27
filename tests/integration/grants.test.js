/**
 * Integration tests — Grant endpoints
 *
 * POST   /api/grants
 * GET    /api/grants
 * GET    /api/grants/:id
 * PUT    /api/grants/:id
 * DELETE /api/grants/:id
 */

const request  = require('supertest');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcrypt');
const app      = require('../../src/app');
const { sequelize, User, Role, Grant } = require('../../src/models');

/* ─── Test helpers ────────────────────────────────────────────────────────── */

const makeToken = (userId, roles) =>
  jwt.sign({ userId, roles }, process.env.JWT_SECRET, { expiresIn: '1h' });

let grantorToken, grantor2Token, granteeToken, adminToken;
let grantorId, grantor2Id, granteeId, adminId;

/* ─── Lifecycle ───────────────────────────────────────────────────────────── */

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const [adminRole, grantorRole, granteeRole] = await Role.bulkCreate([
    { name: 'ADMIN' },
    { name: 'GRANTOR' },
    { name: 'GRANTEE' },
  ]);

  const mkUser = async (name, email, roleName, role) => {
    const u = await User.create({
      name, email, password_hash: await bcrypt.hash('pass', 10),
    });
    await u.addRole(role);
    return u;
  };

  const admin    = await mkUser('Admin',    'admin@grants.test',    'ADMIN',   adminRole);
  const grantor  = await mkUser('Grantor1', 'grantor1@grants.test', 'GRANTOR', grantorRole);
  const grantor2 = await mkUser('Grantor2', 'grantor2@grants.test', 'GRANTOR', grantorRole);
  const grantee  = await mkUser('Grantee',  'grantee@grants.test',  'GRANTEE', granteeRole);

  adminId    = admin.id;
  grantorId  = grantor.id;
  grantor2Id = grantor2.id;
  granteeId  = grantee.id;

  adminToken    = makeToken(adminId,    ['ADMIN']);
  grantorToken  = makeToken(grantorId,  ['GRANTOR']);
  grantor2Token = makeToken(grantor2Id, ['GRANTOR']);
  granteeToken  = makeToken(granteeId,  ['GRANTEE']);
});

afterAll(async () => {
  await sequelize.close();
});

/* ─── POST /api/grants ───────────────────────────────────────────────────── */

describe('POST /api/grants', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app)
      .post('/api/grants')
      .send({ title: 'G', description: 'D', amount: 100 });
    expect(res.status).toBe(401);
  });

  it('should return 403 when GRANTEE tries to create a grant', async () => {
    const res = await request(app)
      .post('/api/grants')
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ title: 'G', description: 'D', amount: 100 });
    expect(res.status).toBe(403);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/grants')
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({ title: 'G' }); // missing description, amount
    expect(res.status).toBe(400);
  });

  it('should create a grant as GRANTOR and return 201', async () => {
    const res = await request(app)
      .post('/api/grants')
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({ title: 'Science Fund', description: 'Research grant', amount: 50000 });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('title', 'Science Fund');
    expect(res.body).toHaveProperty('grantor_id', grantorId);
  });
});

/* ─── GET /api/grants ────────────────────────────────────────────────────── */

describe('GET /api/grants', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app).get('/api/grants');
    expect(res.status).toBe(401);
  });

  it('should return 200 with an array for any authenticated user', async () => {
    const res = await request(app)
      .get('/api/grants')
      .set('Authorization', `Bearer ${granteeToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

/* ─── GET /api/grants/:id ────────────────────────────────────────────────── */

describe('GET /api/grants/:id', () => {
  let grantId;

  beforeAll(async () => {
    const g = await Grant.create({
      title: 'Single Grant', description: 'desc', amount: 1000, grantor_id: grantorId,
    });
    grantId = g.id;
  });

  it('should return 200 with the grant object', async () => {
    const res = await request(app)
      .get(`/api/grants/${grantId}`)
      .set('Authorization', `Bearer ${granteeToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id', grantId);
  });

  it('should return 404 for a non-existent id', async () => {
    const res = await request(app)
      .get('/api/grants/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${grantorToken}`);

    expect(res.status).toBe(404);
  });
});

/* ─── PUT /api/grants/:id ────────────────────────────────────────────────── */

describe('PUT /api/grants/:id', () => {
  let grantId;

  beforeAll(async () => {
    const g = await Grant.create({
      title: 'Original Title', description: 'orig desc', amount: 1000, grantor_id: grantorId,
    });
    grantId = g.id;
  });

  it('should return 403 when GRANTEE tries to update', async () => {
    const res = await request(app)
      .put(`/api/grants/${grantId}`)
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ title: 'Hack' });
    expect(res.status).toBe(403);
  });

  it('should return 403 when a different GRANTOR tries to update', async () => {
    const res = await request(app)
      .put(`/api/grants/${grantId}`)
      .set('Authorization', `Bearer ${grantor2Token}`)
      .send({ title: 'Hijacked' });
    expect(res.status).toBe(403);
  });

  it('should return 200 when the owning GRANTOR updates', async () => {
    const res = await request(app)
      .put(`/api/grants/${grantId}`)
      .set('Authorization', `Bearer ${grantorToken}`)
      .send({ title: 'Updated Title', amount: 2000 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('title', 'Updated Title');
  });
});

/* ─── DELETE /api/grants/:id ─────────────────────────────────────────────── */

describe('DELETE /api/grants/:id', () => {
  const createGrant = async (grantorId) =>
    Grant.create({ title: 'To Delete', description: 'desc', amount: 100, grantor_id: grantorId });

  it('should return 403 when GRANTEE tries to delete', async () => {
    const g   = await createGrant(grantorId);
    const res = await request(app)
      .delete(`/api/grants/${g.id}`)
      .set('Authorization', `Bearer ${granteeToken}`);
    expect(res.status).toBe(403);
  });

  it('should return 403 when a different GRANTOR tries to delete', async () => {
    const g   = await createGrant(grantorId);
    const res = await request(app)
      .delete(`/api/grants/${g.id}`)
      .set('Authorization', `Bearer ${grantor2Token}`);
    expect(res.status).toBe(403);
  });

  it('should allow the owning GRANTOR to delete', async () => {
    const g   = await createGrant(grantorId);
    const res = await request(app)
      .delete(`/api/grants/${g.id}`)
      .set('Authorization', `Bearer ${grantorToken}`);
    expect(res.status).toBe(200);
  });

  it('should allow ADMIN to delete any grant', async () => {
    const g   = await createGrant(grantorId);
    const res = await request(app)
      .delete(`/api/grants/${g.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('should return 404 for a non-existent grant', async () => {
    const res = await request(app)
      .delete('/api/grants/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${grantorToken}`);
    expect(res.status).toBe(404);
  });
});
