const express  = require('express');
const passport = require('../config/passport');
const { register, login, googleCallback } = require('../controllers/authController');

const router = express.Router();

/* ─── Local auth ─────────────────────────────────────────────────────────── */
router.post('/register', register);
router.post('/login',    login);

/* ─── Google OAuth 2.0 ───────────────────────────────────────────────────── */
router.get('/google', (req, res, next) => {
  // Guard: return 501 if OAuth is not configured (e.g. in test / local dev)
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res
      .status(501)
      .json({ message: 'Google OAuth is not configured on this server.' });
  }
  return passport.authenticate('google', {
    scope:   ['profile', 'email'],
    session: false,
  })(req, res, next);
});

router.get(
  '/google/callback',
  (req, res, next) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(501).json({ message: 'Google OAuth is not configured.' });
    }
    return passport.authenticate('google', {
      session:         false,
      failureRedirect: '/api/auth/failure',
    })(req, res, next);
  },
  googleCallback
);

router.get('/failure', (req, res) => {
  res.status(401).json({ message: 'OAuth authentication failed.' });
});

module.exports = router;
