const authService    = require('../services/authService');
const { generateToken } = require('../services/authService');

/* ─── POST /api/auth/register ────────────────────────────────────────────── */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'name, email, and password are required.' });
    }

    const user = await authService.register({ name, email, password });
    return res.status(201).json(user);
  } catch (err) {
    return next(err);
  }
};

/* ─── POST /api/auth/login ───────────────────────────────────────────────── */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'email and password are required.' });
    }

    const result = await authService.login({ email, password });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
};

/* ─── GET /api/auth/google/callback ─────────────────────────────────────── */
// Passport has already verified the OAuth code and populated req.user.
const googleCallback = (req, res, next) => {
  try {
    const accessToken = generateToken(req.user);
    return res.status(200).json({ accessToken });
  } catch (err) {
    return next(err);
  }
};

module.exports = { register, login, googleCallback };
