const userService = require('../services/userService');

/* ─── GET /api/users  (ADMIN only) ──────────────────────────────────────── */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await userService.getAllUsers();
    return res.status(200).json(users);
  } catch (err) {
    return next(err);
  }
};

/* ─── POST /api/users/:userId/roles  (ADMIN only) ───────────────────────── */
const assignRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { roleName } = req.body;

    if (!roleName) {
      return res.status(400).json({ message: 'roleName is required.' });
    }

    const user = await userService.assignRole(userId, roleName);
    return res.status(200).json({ message: 'Role assigned successfully.', user });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getAllUsers, assignRole };
