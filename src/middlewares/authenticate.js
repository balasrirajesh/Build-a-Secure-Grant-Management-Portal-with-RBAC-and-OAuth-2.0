const jwt = require('jsonwebtoken');

/**
 * authenticateJWT
 *
 * Extracts the Bearer token from the Authorization header, verifies it, and
 * attaches the decoded payload to `req.user`.
 *
 * Returns 401 if the header is missing or the token is invalid/expired.
 */
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ message: 'Authorization token missing. Please log in.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded; // { userId, roles, iat, exp }
    return next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: 'Token is invalid or has expired. Please log in again.' });
  }
};

module.exports = authenticateJWT;
