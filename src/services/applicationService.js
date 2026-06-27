const { Application, Grant, User } = require('../models');

/**
 * Submit an application for a grant (GRANTEE action).
 * Prevents duplicate applications from the same grantee.
 */
const applyToGrant = async ({ grantId, granteeId, proposal }) => {
  const grant = await Grant.findByPk(grantId);
  if (!grant) {
    const err = new Error('Grant not found.');
    err.status = 404;
    throw err;
  }

  const existing = await Application.findOne({
    where: { grant_id: grantId, grantee_id: granteeId },
  });
  if (existing) {
    const err = new Error('You have already submitted an application for this grant.');
    err.status = 409;
    throw err;
  }

  const application = await Application.create({
    grant_id:   grantId,
    grantee_id: granteeId,
    proposal,
    status:     'submitted',
  });

  return application;
};

/**
 * List all applications for a grant (GRANTOR who owns the grant only).
 */
const getApplicationsByGrant = async (grantId, requestingUserId) => {
  const grant = await Grant.findByPk(grantId);
  if (!grant) {
    const err = new Error('Grant not found.');
    err.status = 404;
    throw err;
  }

  if (grant.grantor_id !== requestingUserId) {
    const err = new Error(
      'Forbidden: only the grant owner can view its applications.'
    );
    err.status = 403;
    throw err;
  }

  return Application.findAll({
    where: { grant_id: grantId },
    include: [
      { model: User, as: 'grantee', attributes: ['id', 'name', 'email'] },
    ],
    order: [['created_at', 'DESC']],
  });
};

/**
 * Get a single application.
 * Accessible by: the grantee who submitted it, the grantor who owns the grant,
 * or an ADMIN.
 */
const getApplicationById = async (appId, requestingUserId, roles) => {
  const application = await Application.findByPk(appId, {
    include: [
      { model: Grant,  as: 'grant'   },
      { model: User,   as: 'grantee', attributes: ['id', 'name', 'email'] },
    ],
  });

  if (!application) {
    const err = new Error('Application not found.');
    err.status = 404;
    throw err;
  }

  const isGrantee = application.grantee_id === requestingUserId;
  const isGrantor = application.grant.grantor_id === requestingUserId;
  const isAdmin   = Array.isArray(roles) && roles.includes('ADMIN');

  if (!isGrantee && !isGrantor && !isAdmin) {
    const err = new Error('Forbidden: you do not have access to this application.');
    err.status = 403;
    throw err;
  }

  return application;
};

/**
 * Update the status of an application (GRANTOR who owns the parent grant).
 */
const updateApplicationStatus = async (appId, status, requestingUserId) => {
  const application = await Application.findByPk(appId, {
    include: [{ model: Grant, as: 'grant' }],
  });
  if (!application) {
    const err = new Error('Application not found.');
    err.status = 404;
    throw err;
  }

  if (application.grant.grantor_id !== requestingUserId) {
    const err = new Error('Forbidden: only the grant owner can update application status.');
    err.status = 403;
    throw err;
  }

  await application.update({ status });
  return application;
};

module.exports = {
  applyToGrant,
  getApplicationsByGrant,
  getApplicationById,
  updateApplicationStatus,
};
