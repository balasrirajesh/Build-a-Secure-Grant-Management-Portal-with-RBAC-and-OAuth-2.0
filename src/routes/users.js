const express      = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize    = require('../middlewares/authorize');
const { getAllUsers, assignRole } = require('../controllers/userController');

const router = express.Router();

// All user-management routes require authentication
router.use(authenticate);

/**
 * GET /api/users
 * List all users — ADMIN only.
 */
router.get('/', authorize('ADMIN'), getAllUsers);

/**
 * POST /api/users/:userId/roles
 * Assign a role to a user — ADMIN only.
 * Body: { "roleName": "GRANTOR" }
 */
router.post('/:userId/roles', authorize('ADMIN'), assignRole);

module.exports = router;
