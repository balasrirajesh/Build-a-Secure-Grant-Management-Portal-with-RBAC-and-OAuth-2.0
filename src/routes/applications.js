const express      = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize    = require('../middlewares/authorize');
const {
  getApplicationById,
  updateApplicationStatus,
} = require('../controllers/applicationController');

const router = express.Router();

router.use(authenticate);

/**
 * GET /api/applications/:appId
 * Accessible by: the submitting GRANTEE, the GRANTOR of the parent grant, or ADMIN.
 * Fine-grained ownership check is performed inside the service layer.
 */
router.get(
  '/:appId',
  authorize('ADMIN', 'GRANTOR', 'GRANTEE'),
  getApplicationById
);

/**
 * PATCH /api/applications/:appId/status
 * Update the review status — GRANTOR who owns the parent grant only.
 * Body: { "status": "approved" | "rejected" | "under_review" }
 */
router.patch(
  '/:appId/status',
  authorize('GRANTOR', 'ADMIN'),
  updateApplicationStatus
);

module.exports = router;
