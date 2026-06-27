require('dotenv').config();

const express      = require('express');
const cors         = require('cors');
const passport     = require('./config/passport');

const authRoutes        = require('./routes/auth');
const userRoutes        = require('./routes/users');
const grantRoutes       = require('./routes/grants');
const applicationRoutes = require('./routes/applications');
const errorHandler      = require('./middlewares/errorHandler');

const app = express();

/* ─── Core middleware ─────────────────────────────────────────────────────── */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

/* ─── Health check ───────────────────────────────────────────────────────── */
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status:    'ok',
    service:   'grant-management-portal',
    timestamp: new Date().toISOString(),
  });
});

/* ─── API Routes ──────────────────────────────────────────────────────────── */
app.use('/api/auth',         authRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/grants',       grantRoutes);
app.use('/api/applications', applicationRoutes);

/* ─── 404 handler ────────────────────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found.` });
});

/* ─── Global error handler (must be last) ───────────────────────────────── */
app.use(errorHandler);

module.exports = app;
