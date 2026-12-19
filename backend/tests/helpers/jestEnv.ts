// Ensure backend unit/integration tests run with deterministic, isolated defaults
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = ':memory:';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-characters-long';
}
