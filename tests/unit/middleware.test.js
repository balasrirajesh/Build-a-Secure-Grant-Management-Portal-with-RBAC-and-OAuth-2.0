/**
 * Unit tests — Middleware
 *
 * Pure unit tests using Jest mocks — no DB or HTTP server required.
 */

const jwt          = require('jsonwebtoken');
const authenticate = require('../../src/middlewares/authenticate');
const authorize    = require('../../src/middlewares/authorize');
const errorHandler = require('../../src/middlewares/errorHandler');

/* ─── authenticate ────────────────────────────────────────────────────────── */

describe('authenticate middleware', () => {
  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json   = jest.fn().mockReturnValue(res);
    return res;
  };

  it('should return 401 when Authorization header is absent', () => {
    const req  = { headers: {} };
    const res  = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when the Authorization header is not a Bearer token', () => {
    const req  = { headers: { authorization: 'Basic abc123' } };
    const res  = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when the token is malformed', () => {
    const req  = { headers: { authorization: 'Bearer not.a.valid.token' } };
    const res  = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when the token is expired', () => {
    const expiredToken = jwt.sign(
      { userId: 'u1', roles: ['GRANTEE'] },
      process.env.JWT_SECRET,
      { expiresIn: -1 } // already expired
    );

    const req  = { headers: { authorization: `Bearer ${expiredToken}` } };
    const res  = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('should call next() and attach decoded payload to req.user for a valid token', () => {
    const token = jwt.sign(
      { userId: 'u1', roles: ['GRANTOR'] },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const req  = { headers: { authorization: `Bearer ${token}` } };
    const res  = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toMatchObject({ userId: 'u1', roles: ['GRANTOR'] });
  });
});

/* ─── authorize ───────────────────────────────────────────────────────────── */

describe('authorize middleware', () => {
  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json   = jest.fn().mockReturnValue(res);
    return res;
  };

  it('should return 403 when req.user is undefined', () => {
    const req  = {};
    const res  = mockRes();
    const next = jest.fn();

    authorize('ADMIN')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 403 when req.user.roles is missing', () => {
    const req  = { user: { userId: 'u1' } };
    const res  = mockRes();
    const next = jest.fn();

    authorize('GRANTOR')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('should return 403 when user does not have the required role', () => {
    const req  = { user: { userId: 'u1', roles: ['GRANTEE'] } };
    const res  = mockRes();
    const next = jest.fn();

    authorize('GRANTOR')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('should call next() when user has the required role (single)', () => {
    const req  = { user: { userId: 'u1', roles: ['GRANTOR'] } };
    const res  = mockRes();
    const next = jest.fn();

    authorize('GRANTOR')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('should call next() when user has ANY of multiple allowed roles', () => {
    const req  = { user: { userId: 'u1', roles: ['ADMIN'] } };
    const res  = mockRes();
    const next = jest.fn();

    authorize('GRANTOR', 'ADMIN')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('should call next() when user has multiple roles and one matches', () => {
    const req  = { user: { userId: 'u1', roles: ['GRANTEE', 'GRANTOR'] } };
    const res  = mockRes();
    const next = jest.fn();

    authorize('GRANTOR')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});

/* ─── errorHandler ────────────────────────────────────────────────────────── */

describe('errorHandler middleware', () => {
  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json   = jest.fn().mockReturnValue(res);
    return res;
  };

  it('should use err.status when provided', () => {
    const err  = { status: 404, message: 'Not found' };
    const res  = mockRes();

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Not found' }));
  });

  it('should default to 500 when err.status is missing', () => {
    const err  = new Error('Something went wrong');
    const res  = mockRes();

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
