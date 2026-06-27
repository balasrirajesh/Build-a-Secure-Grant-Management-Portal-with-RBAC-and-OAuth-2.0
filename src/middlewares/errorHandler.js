/**
 * Global Express error handler.
 * Must be registered LAST (after all routes) in app.js.
 *
 * Respects an optional `err.status` property set by service-layer errors
 * so that business-rule violations (404, 403, 409, …) surface correctly.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status  = err.status || 500;
  const message = err.message || 'Internal Server Error';

  if (status === 500) {
    console.error('[ERROR]', err.stack || err.message);
  }

  return res.status(status).json({
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
