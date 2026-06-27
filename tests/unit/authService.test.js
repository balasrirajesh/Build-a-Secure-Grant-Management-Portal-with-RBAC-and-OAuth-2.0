/**
 * Unit tests — Auth Service
 *
 * Uses SQLite (in-memory) via the test database config.
 * No network connections required.
 */

const jwt = require('jsonwebtoken');
const { sequelize, Role } = require('../../src/models');
const authService = require('../../src/services/authService');

/* ─── Lifecycle ───────────────────────────────────────────────────────────── */

beforeAll(async () => {
  await sequelize.sync({ force: true });
  // Seed the roles that the service depends on
  await Role.bulkCreate([
    { name: 'ADMIN' },
    { name: 'GRANTOR' },
    { name: 'GRANTEE' },
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

/* ─── generateToken ───────────────────────────────────────────────────────── */

describe('generateToken()', () => {
  it('should include userId and roles in JWT payload', () => {
    const mockUser = { id: 'user-uuid-1', Roles: [{ name: 'GRANTEE' }] };
    const token    = authService.generateToken(mockUser);
    const decoded  = jwt.verify(token, process.env.JWT_SECRET);

    expect(decoded).toMatchObject({
      userId: 'user-uuid-1',
      roles:  ['GRANTEE'],
    });
    expect(decoded).toHaveProperty('iat');
    expect(decoded).toHaveProperty('exp');
  });

  it('should return an empty roles array when user has no Roles', () => {
    const mockUser = { id: 'user-uuid-2', Roles: [] };
    const token    = authService.generateToken(mockUser);
    const decoded  = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.roles).toEqual([]);
  });

  it('should handle users without a Roles property', () => {
    const mockUser = { id: 'user-uuid-3' };
    const token    = authService.generateToken(mockUser);
    const decoded  = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.roles).toEqual([]);
  });
});

/* ─── register ────────────────────────────────────────────────────────────── */

describe('register()', () => {
  it('should create a user and return { id, name, email }', async () => {
    const result = await authService.register({
      name:     'Alice',
      email:    'alice@auth-unit.com',
      password: 'Password123!',
    });

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('name',  'Alice');
    expect(result).toHaveProperty('email', 'alice@auth-unit.com');
    expect(result).not.toHaveProperty('password_hash');
  });

  it('should throw 409 when the email is already registered', async () => {
    await authService.register({
      name: 'Bob', email: 'bob@auth-unit.com', password: 'pass',
    });

    await expect(
      authService.register({ name: 'Bob2', email: 'bob@auth-unit.com', password: 'pass' })
    ).rejects.toMatchObject({ status: 409 });
  });
});

/* ─── login ───────────────────────────────────────────────────────────────── */

describe('login()', () => {
  beforeAll(async () => {
    await authService.register({
      name:     'Charlie',
      email:    'charlie@auth-unit.com',
      password: 'SecretPass99!',
    });
  });

  it('should return { accessToken } on valid credentials', async () => {
    const result = await authService.login({
      email:    'charlie@auth-unit.com',
      password: 'SecretPass99!',
    });
    expect(result).toHaveProperty('accessToken');
    expect(typeof result.accessToken).toBe('string');

    // Verify token structure
    const decoded = jwt.verify(result.accessToken, process.env.JWT_SECRET);
    expect(decoded).toHaveProperty('userId');
    expect(Array.isArray(decoded.roles)).toBe(true);
  });

  it('should throw 401 on wrong password', async () => {
    await expect(
      authService.login({ email: 'charlie@auth-unit.com', password: 'wrongpassword' })
    ).rejects.toMatchObject({ status: 401 });
  });

  it('should throw 401 when user does not exist', async () => {
    await expect(
      authService.login({ email: 'nobody@example.com', password: 'pass' })
    ).rejects.toMatchObject({ status: 401 });
  });
});
