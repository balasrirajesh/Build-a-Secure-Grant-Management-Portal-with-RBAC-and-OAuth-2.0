/**
 * Global test setup — runs before every test file.
 * Sets environment variables so the app uses SQLite (in-memory) instead of
 * PostgreSQL, and a deterministic JWT secret.
 */
process.env.NODE_ENV  = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only';
process.env.JWT_EXPIRES_IN = '1h';
