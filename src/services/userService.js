const { User, Role } = require('../models');

/**
 * Assign a role to a user (ADMIN-only operation).
 * Idempotent — adding a role a user already has is a no-op.
 *
 * @param {string} userId   - UUID of the target user
 * @param {string} roleName - e.g. 'GRANTOR'
 * @returns {object} Updated user with roles (password_hash excluded)
 */
const assignRole = async (userId, roleName) => {
  const user = await User.findByPk(userId, {
    include: [{ model: Role, through: { attributes: [] } }],
  });
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }

  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) {
    const err = new Error(
      `Role '${roleName}' does not exist. Valid roles: ADMIN, GRANTOR, GRANTEE.`
    );
    err.status = 400;
    throw err;
  }

  await user.addRole(role); // Sequelize no-ops if already assigned

  // Return fresh copy with current roles
  const updated = await User.findByPk(userId, {
    include: [{ model: Role, through: { attributes: [] } }],
    attributes: { exclude: ['password_hash'] },
  });
  return updated;
};

/**
 * List all users (ADMIN-only).
 * @returns {User[]}
 */
const getAllUsers = async () => {
  return User.findAll({
    include: [{ model: Role, through: { attributes: [] } }],
    attributes: { exclude: ['password_hash'] },
  });
};

module.exports = { assignRole, getAllUsers };
