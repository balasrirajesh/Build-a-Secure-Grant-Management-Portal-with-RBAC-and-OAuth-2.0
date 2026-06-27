/**
 * authorize(...requiredRoles)
 *
 * RBAC middleware factory. Call with one or more allowed role names.
 * Returns a middleware that checks whether `req.user.roles` contains
 * at least one of the required roles.
 *
 * Must be used AFTER authenticateJWT so `req.user` is already populated.
 *
 * Returns 403 Forbidden if the user lacks the required role(s).
 *
 * @example
 *   router.post('/', authenticate, authorize('GRANTOR'), createGrant);
 *   router.get('/',  authenticate, authorize('ADMIN', 'GRANTOR', 'GRANTEE'), listGrants);
 */
const authorize = (...requiredRoles) => {
  return (req, res, next) => {
    if (!req.user || !Array.isArray(req.user.roles)) {
      return res.status(403).json({
        message: 'Access forbidden: no role information found in token.',
      });
    }

    const hasRole = requiredRoles.some((role) => req.user.roles.includes(role));

    if (!hasRole) {
      return res.status(403).json({
        message: `Access forbidden: requires one of [${requiredRoles.join(', ')}].`,
      });
    }

    return next();
  };
};

module.exports = authorize;
