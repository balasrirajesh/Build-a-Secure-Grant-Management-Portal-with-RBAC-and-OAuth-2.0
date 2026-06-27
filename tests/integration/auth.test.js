/**
 * Integration tests — Auth endpoints
 *
 * POST /api/auth/register
 * POST /api/auth/login
 * GET  /api/health
 */

const request           = require('supertest');
const app               = require('../../src/app');
const { sequelize, Role } = require('../../src/models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
  await Role.bulkCreate([
    { name: 'ADMIN' },
    { name: 'GRANTOR' },
    { name: 'GRANTEE' },
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

/* ─── Health ──────────────────────────────────────────────────────────────── */

describe('GET /api/health', () => {
  it('should return 200 with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok' });
  });
});

/* ─── POST /api/auth/register ────────────────────────────────────────────── */

describe('POST /api/auth/register', () => {
  it('should register a new user and return 201 with id/name/email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice Reg', email: 'alice@reg.test', password: 'Secure123!' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('name',  'Alice Reg');
    expect(res.body).toHaveProperty('email', 'alice@reg.test');
    expect(res.body).not.toHaveProperty('password_hash');
  });

  it('should return 409 when email is already registered', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@reg.test', password: 'pass' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob2', email: 'bob@reg.test', password: 'pass' });

    expect(res.status).toBe(409);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'incomplete@reg.test' }); // missing name & password

    expect(res.status).toBe(400);
  });

  it('should return 400 when email is missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'No Email', password: 'pass' });

    expect(res.status).toBe(400);
  });
});

/* ─── POST /api/auth/login ───────────────────────────────────────────────── */

describe('POST /api/auth/login', () => {
  beforeAll(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Charlie Login', email: 'charlie@login.test', password: 'MyPassword99!' });
  });

  it('should return 200 with accessToken on valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'charlie@login.test', password: 'MyPassword99!' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(typeof res.body.accessToken).toBe('string');
  });

  it('should return 401 on wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'charlie@login.test', password: 'WrongPassword' });

    expect(res.status).toBe(401);
  });

  it('should return 401 when user does not exist', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@login.test', password: 'pass' });

    expect(res.status).toBe(401);
  });

  it('should return 400 when fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'charlie@login.test' }); // no password

    expect(res.status).toBe(400);
  });
});

/* ─── OAuth endpoints (unconfigured server) ──────────────────────────────── */

describe('GET /api/auth/google (OAuth not configured)', () => {
  it('should return 501 when GOOGLE_CLIENT_ID is not set', async () => {
    const res = await request(app).get('/api/auth/google');
    expect(res.status).toBe(501);
  });
});
