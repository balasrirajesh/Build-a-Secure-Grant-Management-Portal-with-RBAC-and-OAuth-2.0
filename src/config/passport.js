const passport = require('passport');
const { Strategy: LocalStrategy }  = require('passport-local');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const bcrypt = require('bcrypt');

// Models are loaded lazily here to avoid circular dependency issues at startup.
const getModels = () => require('../models');

/* ─── Local Strategy ──────────────────────────────────────────────────────── */
passport.use(
  new LocalStrategy(
    { usernameField: 'email', passwordField: 'password' },
    async (email, password, done) => {
      try {
        const { User, Role } = getModels();
        const user = await User.findOne({
          where: { email },
          include: [{ model: Role, through: { attributes: [] } }],
        });

        if (!user || !user.password_hash) {
          return done(null, false, { message: 'Invalid credentials.' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
          return done(null, false, { message: 'Invalid credentials.' });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

/* ─── Google OAuth 2.0 Strategy ──────────────────────────────────────────── */
// Only register if credentials are provided (allows tests to skip OAuth setup)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID:     process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL:  process.env.GOOGLE_CALLBACK_URL ||
                      'http://localhost:3000/api/auth/google/callback',
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const { User, Role } = getModels();
          const email = profile.emails?.[0]?.value;

          // 1. Look for an existing user by oauth provider + id
          let user = await User.findOne({
            where: { oauth_provider: 'google', oauth_id: profile.id },
            include: [{ model: Role, through: { attributes: [] } }],
          });

          // 2. Fall back to email match (user may have registered locally first)
          if (!user && email) {
            user = await User.findOne({
              where: { email },
              include: [{ model: Role, through: { attributes: [] } }],
            });
            if (user) {
              // Link the OAuth provider to the existing account
              await user.update({ oauth_provider: 'google', oauth_id: profile.id });
            }
          }

          // 3. Brand-new user — create and assign GRANTEE role
          if (!user) {
            user = await User.create({
              name:           profile.displayName || email || 'Unknown',
              email:          email,
              oauth_provider: 'google',
              oauth_id:       profile.id,
            });

            const granteeRole = await Role.findOne({ where: { name: 'GRANTEE' } });
            if (granteeRole) await user.addRole(granteeRole);

            user = await User.findByPk(user.id, {
              include: [{ model: Role, through: { attributes: [] } }],
            });
          }

          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
}

module.exports = passport;
