const grantService = require('../services/grantService');

/* ─── POST /api/grants  (GRANTOR) ───────────────────────────────────────── */
const createGrant = async (req, res, next) => {
  try {
    const { title, description, amount } = req.body;

    if (!title || !description || amount === undefined) {
      return res
        .status(400)
        .json({ message: 'title, description, and amount are required.' });
    }

    const grant = await grantService.createGrant({
      title,
      description,
      amount,
      grantorId: req.user.userId,
    });

    return res.status(201).json(grant);
  } catch (err) {
    return next(err);
  }
};

/* ─── GET /api/grants  (any authenticated) ──────────────────────────────── */
const getAllGrants = async (req, res, next) => {
  try {
    const grants = await grantService.getAllGrants();
    return res.status(200).json(grants);
  } catch (err) {
    return next(err);
  }
};

/* ─── GET /api/grants/:id  (any authenticated) ──────────────────────────── */
const getGrantById = async (req, res, next) => {
  try {
    const grant = await grantService.getGrantById(req.params.id);
    return res.status(200).json(grant);
  } catch (err) {
    return next(err);
  }
};

/* ─── PUT /api/grants/:id  (GRANTOR — owner only) ───────────────────────── */
const updateGrant = async (req, res, next) => {
  try {
    const grant = await grantService.updateGrant(
      req.params.id,
      req.body,
      req.user.userId
    );
    return res.status(200).json(grant);
  } catch (err) {
    return next(err);
  }
};

/* ─── DELETE /api/grants/:id  (GRANTOR owner or ADMIN) ─────────────────── */
const deleteGrant = async (req, res, next) => {
  try {
    const result = await grantService.deleteGrant(
      req.params.id,
      req.user.userId,
      req.user.roles
    );
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

module.exports = { createGrant, getAllGrants, getGrantById, updateGrant, deleteGrant };
