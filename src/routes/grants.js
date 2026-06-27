const express      = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize    = require('../middlewares/authorize');
const {
  createGrant,
  getAllGrants,
  getGrantById,
  updateGrant,
  deleteGrant,
} = require('../controllers/grantController');
const {
  applyToGrant,
  getApplicationsByGrant,
} = require('../controllers/applicationController');

const router = express.Router();

// All grant routes require a valid JWT
router.use(authenticate);

/**
 * POST   /api/grants            — GRANTOR: create a new grant
 * GET    /api/grants            — Any authenticated user: list grants
 * GET    /api/grants/:id        — Any authenticated user: get one grant
 * PUT    /api/grants/:id        — GRANTOR (owner only): update grant
 * DELETE /api/grants/:id        — GRANTOR (owner) or ADMIN: delete grant
 *
 * POST   /api/grants/:id/apply           — GRANTEE: submit application
 * GET    /api/grants/:id/applications    — GRANTOR (owner only): list applications
 */
router.post(  '/',                    authorize('GRANTOR'),                         createGrant);
router.get(   '/',                    authorize('ADMIN', 'GRANTOR', 'GRANTEE'),     getAllGrants);
router.get(   '/:id',                 authorize('ADMIN', 'GRANTOR', 'GRANTEE'),     getGrantById);
router.put(   '/:id',                 authorize('GRANTOR'),                         updateGrant);
router.delete('/:id',                 authorize('GRANTOR', 'ADMIN'),                deleteGrant);

// Application sub-resources
router.post(  '/:id/apply',           authorize('GRANTEE'),                         applyToGrant);
router.get(   '/:id/applications',    authorize('GRANTOR'),                         getApplicationsByGrant);

module.exports = router;
