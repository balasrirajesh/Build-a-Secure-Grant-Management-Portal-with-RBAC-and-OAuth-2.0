const applicationService = require('../services/applicationService');

/* ─── POST /api/grants/:id/apply  (GRANTEE) ─────────────────────────────── */
const applyToGrant = async (req, res, next) => {
  try {
    const { proposal } = req.body;

    if (!proposal) {
      return res.status(400).json({ message: 'proposal is required.' });
    }

    const application = await applicationService.applyToGrant({
      grantId:  req.params.id,
      granteeId: req.user.userId,
      proposal,
    });

    return res.status(201).json(application);
  } catch (err) {
    return next(err);
  }
};

/* ─── GET /api/grants/:id/applications  (GRANTOR — owner only) ──────────── */
const getApplicationsByGrant = async (req, res, next) => {
  try {
    const applications = await applicationService.getApplicationsByGrant(
      req.params.id,
      req.user.userId
    );
    return res.status(200).json(applications);
  } catch (err) {
    return next(err);
  }
};

/* ─── GET /api/applications/:appId  (grantee, grantor, or ADMIN) ────────── */
const getApplicationById = async (req, res, next) => {
  try {
    const application = await applicationService.getApplicationById(
      req.params.appId,
      req.user.userId,
      req.user.roles
    );
    return res.status(200).json(application);
  } catch (err) {
    return next(err);
  }
};

/* ─── PATCH /api/applications/:appId/status  (GRANTOR — owner of grant) ─── */
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'status is required.' });
    }
    const updated = await applicationService.updateApplicationStatus(
      req.params.appId,
      status,
      req.user.userId
    );
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  applyToGrant,
  getApplicationsByGrant,
  getApplicationById,
  updateApplicationStatus,
};
