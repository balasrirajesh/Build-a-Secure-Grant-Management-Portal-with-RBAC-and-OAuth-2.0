/**
 * Integration tests — Users & RBAC endpoints
 *
 * GET  /api/users
 * POST /api/users/:userId/roles
 */

const request  = require('supertest');
const jwt      = require('jsonwebtoken');
const bcrypt   = require('bcrypt');
const app      = require('../../src/app');
const { sequelize, User, Role } = require('../../src/models');

/* ─── Test helpers ────────────────────────────────────────────────────────── */

const makeToken = (userId, roles) =>
  jwt.sign({ userId, roles }, process.env.JWT_SECRET, { expiresIn: '1h' });

let adminToken, granteeToken, newUserId;

/* ─── Lifecycle ───────────────────────────────────────────────────────────── */

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const [adminRole, , granteeRole] = await Role.bulkCreate([
    { name: 'ADMIN' },
    { name: 'GRANTOR' },
    { name: 'GRANTEE' },
  ]);

  // Admin user
  const admin = await User.create({
    name: 'Admin', email: 'admin@users.test',
    password_hash: await bcrypt.hash('adminpass', 10),
  });
  await admin.addRole(adminRole);
  adminToken = makeToken(admin.id, ['ADMIN']);

  // Grantee user (will be the target for role assignment)
  const grantee = await User.create({
    name: 'Grantee', email: 'grantee@users.test',
    password_hash: await bcrypt.hash('granteepass', 10),
  });
  await grantee.addRole(granteeRole);
  granteeToken = makeToken(grantee.id, ['GRANTEE']);
  newUserId    = grantee.id;
});

afterAll(async () => {
  await sequelize.close();
});

/* ─── GET /api/users ─────────────────────────────────────────────────────── */

describe('GET /api/users', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('should return 403 for a non-ADMIN user', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${granteeToken}`);
    expect(res.status).toBe(403);
  });

  it('should return 200 with user array for an ADMIN', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // password_hash should never appear
    res.body.forEach((u) => expect(u).not.toHaveProperty('password_hash'));
  });
});

/* ─── POST /api/users/:userId/roles ─────────────────────────────────────── */

describe('POST /api/users/:userId/roles', () => {
  it('should return 401 without a token', async () => {
    const res = await request(app)
      .post(`/api/users/${newUserId}/roles`)
      .send({ roleName: 'GRANTOR' });
    expect(res.status).toBe(401);
  });

  it('should return 403 for a non-ADMIN user', async () => {
    const res = await request(app)
      .post(`/api/users/${newUserId}/roles`)
      .set('Authorization', `Bearer ${granteeToken}`)
      .send({ roleName: 'GRANTOR' });
    expect(res.status).toBe(403);
  });

  it('should return 400 when roleName is missing', async () => {
    const res = await request(app)
      .post(`/api/users/${newUserId}/roles`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(res.status).toBe(400);
  });

  it('should return 400 for an unrecognised role name', async () => {
    const res = await request(app)
      .post(`/api/users/${newUserId}/roles`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleName: 'SUPERADMIN' });
    expect(res.status).toBe(400);
  });

  it('should assign a role and return 200 for an ADMIN', async () => {
    const res = await request(app)
      .post(`/api/users/${newUserId}/roles`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleName: 'GRANTOR' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message', 'Role assigned successfully.');
    expect(res.body.user.Roles.map((r) => r.name)).toContain('GRANTOR');
  });

  it('should return 404 for a non-existent userId', async () => {
    const res = await request(app)
      .post(`/api/users/00000000-0000-0000-0000-000000000000/roles`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleName: 'GRANTOR' });
    expect(res.status).toBe(404);
  });
});
