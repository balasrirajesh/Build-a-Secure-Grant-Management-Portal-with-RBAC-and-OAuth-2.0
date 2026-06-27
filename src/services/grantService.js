const { Grant, User } = require('../models');

/**
 * Create a new grant owned by the calling GRANTOR.
 */
const createGrant = async ({ title, description, amount, grantorId }) => {
  const grant = await Grant.create({
    title,
    description,
    amount,
    grantor_id: grantorId,
  });
  return grant;
};

/**
 * Return all grants with grantor info.
 */
const getAllGrants = async () => {
  return Grant.findAll({
    include: [
      { model: User, as: 'grantor', attributes: ['id', 'name', 'email'] },
    ],
    order: [['created_at', 'DESC']],
  });
};

/**
 * Return a single grant by id, or throw 404.
 */
const getGrantById = async (id) => {
  const grant = await Grant.findByPk(id, {
    include: [
      { model: User, as: 'grantor', attributes: ['id', 'name', 'email'] },
    ],
  });
  if (!grant) {
    const err = new Error('Grant not found.');
    err.status = 404;
    throw err;
  }
  return grant;
};

/**
 * Update a grant — only the owning GRANTOR may do this.
 *
 * @param {string} id        - Grant UUID
 * @param {object} updates   - Fields to update (title, description, amount)
 * @param {string} userId    - Requesting user's UUID
 */
const updateGrant = async (id, updates, userId) => {
  const grant = await Grant.findByPk(id);
  if (!grant) {
    const err = new Error('Grant not found.');
    err.status = 404;
    throw err;
  }

  if (grant.grantor_id !== userId) {
    const err = new Error('Forbidden: you are not the owner of this grant.');
    err.status = 403;
    throw err;
  }

  // Only allow safe fields to be updated
  const { title, description, amount } = updates;
  await grant.update({
    ...(title       !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(amount      !== undefined && { amount }),
  });

  return grant;
};

/**
 * Delete a grant — the owning GRANTOR or any ADMIN may do this.
 */
const deleteGrant = async (id, userId, roles) => {
  const grant = await Grant.findByPk(id);
  if (!grant) {
    const err = new Error('Grant not found.');
    err.status = 404;
    throw err;
  }

  const isAdmin = Array.isArray(roles) && roles.includes('ADMIN');
  const isOwner = grant.grantor_id === userId;

  if (!isAdmin && !isOwner) {
    const err = new Error(
      'Forbidden: only the grant owner or an ADMIN can delete this grant.'
    );
    err.status = 403;
    throw err;
  }

  await grant.destroy();
  return { message: 'Grant deleted successfully.' };
};

module.exports = { createGrant, getAllGrants, getGrantById, updateGrant, deleteGrant };
