const bcrypt = require('bcrypt');
const jwt     = require('jsonwebtoken');
const { User, Role } = require('../models');

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

/**
 * Build and sign a JWT for the given user.
 * Payload: { userId, roles[], iat, exp }
 *
 * @param {object} user - Sequelize User instance with eager-loaded Roles[]
 * @returns {string} signed JWT
 */
const generateToken = (user) => {
  const roles = Array.isArray(user.Roles)
    ? user.Roles.map((r) => r.name)
    : [];

  return jwt.sign(
    { userId: user.id, roles },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
};

/* ─── register ────────────────────────────────────────────────────────────── */

/**
 * Create a new local user account.
 * Assigns GRANTEE role by default.
 * @returns {{ id, name, email }} — password hash excluded intentionally
 */
const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    const err = new Error('An account with this email already exists.');
    err.status = 409;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password_hash });

  const granteeRole = await Role.findOne({ where: { name: 'GRANTEE' } });
  if (granteeRole) await user.addRole(granteeRole);

  return { id: user.id, name: user.name, email: user.email };
};

/* ─── login ───────────────────────────────────────────────────────────────── */

/**
 * Validate email + password and issue a JWT.
 * @returns {{ accessToken: string }}
 */
const login = async ({ email, password }) => {
  const user = await User.findOne({
    where: { email },
    include: [{ model: Role, through: { attributes: [] } }],
  });

  if (!user || !user.password_hash) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  return { accessToken: generateToken(user) };
};

module.exports = { register, login, generateToken };
