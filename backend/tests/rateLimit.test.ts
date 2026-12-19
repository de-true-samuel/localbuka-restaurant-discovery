import request from 'supertest';
import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createSeededTestDb, type TestDbHandle } from './helpers/testDb';

describe('FR-B1: TRUST_PROXY configuration', () => {
  const baseEnv: NodeJS.ProcessEnv = {
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret-key-for-rate-limit-suite-32+',
  };

  it('defaults TRUST_PROXY to false and parses boolean or positive hop counts', () => {
    expect(loadEnv(baseEnv).trustProxy).toBe(false);
    expect(loadEnv({ ...baseEnv, TRUST_PROXY: 'false' }).trustProxy).toBe(false);
    expect(loadEnv({ ...baseEnv, TRUST_PROXY: '0' }).trustProxy).toBe(false);
    expect(loadEnv({ ...baseEnv, TRUST_PROXY: 'true' }).trustProxy).toBe(true);
    expect(loadEnv({ ...baseEnv, TRUST_PROXY: '1' }).trustProxy).toBe(1);
    expect(loadEnv({ ...baseEnv, TRUST_PROXY: '2' }).trustProxy).toBe(2);
  });

  it('rejects invalid TRUST_PROXY values', () => {
    expect(() => loadEnv({ ...baseEnv, TRUST_PROXY: 'abc' })).toThrow(/TRUST_PROXY/);
    expect(() => loadEnv({ ...baseEnv, TRUST_PROXY: '-1' })).toThrow(/TRUST_PROXY/);
  });
});

describe('FR-B1: tiered API rate limiting', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('exempts /api/v1/health even when all tier limits are tiny', async () => {
    const app = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      rateLimitConfig: {
        auth: { windowMs: 60_000, limit: 1 },
        reviews: { windowMs: 60_000, limit: 1 },
        read: { windowMs: 60_000, limit: 1 },
      },
    });

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
    }
  });

  it('throttles POST /auth/login and /auth/signup with uniform 429 envelope and headers', async () => {
    const app = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      rateLimitConfig: {
        auth: { windowMs: 60_000, limit: 2 },
        reviews: { windowMs: 60_000, limit: 10 },
        read: { windowMs: 60_000, limit: 10 },
      },
    });

    const first = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1!' });
    const second = await request(app)
      .post('/api/v1/auth/signup')
      .send({ displayName: 'A', email: 'bad', password: 'short' });
    const blocked = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Request-Id', 'req_rl_auth')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1!' });

    expect(first.status).toBe(401);
    expect(second.status).toBe(400);
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
        requestId: 'req_rl_auth',
      },
    });
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(
      blocked.headers['ratelimit-limit'] ?? blocked.headers['ratelimit'],
    ).toBeDefined();
  });

  it('throttles POST /restaurants/:id/reviews before auth and applies read tier to GET /auth/me', async () => {
    const app = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      rateLimitConfig: {
        auth: { windowMs: 60_000, limit: 1 },
        reviews: { windowMs: 60_000, limit: 2 },
        read: { windowMs: 60_000, limit: 3 },
      },
    });

    // Unauthenticated POST /reviews should count toward the moderate tier.
    expect(
      (await request(app).post('/api/v1/restaurants/1/reviews').send({ rating: 5, comment: 'Hi' }))
        .status,
    ).toBe(401);
    expect(
      (await request(app).post('/api/v1/restaurants/1/reviews').send({ rating: 5, comment: 'Hi' }))
        .status,
    ).toBe(401);
    const reviewBlocked = await request(app)
      .post('/api/v1/restaurants/1/reviews')
      .send({ rating: 5, comment: 'Hi' });
    expect(reviewBlocked.status).toBe(429);
    expect(reviewBlocked.body.error.code).toBe('RATE_LIMITED');

    // GET /auth/me uses the generous read tier (limit 3), not strict auth tier (limit 1).
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/v1/filters')).status).toBe(200);
    const readBlocked = await request(app).get('/api/v1/restaurants');
    expect(readBlocked.status).toBe(429);
    expect(readBlocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('ignores spoofed X-Forwarded-For when trustProxy is false and honors it when trustProxy is 1', async () => {
    const untrustedApp = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      trustProxy: false,
      rateLimitConfig: {
        auth: { windowMs: 60_000, limit: 1 },
      },
    });

    expect(
      (
        await request(untrustedApp)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', '203.0.113.10')
          .send({ email: 'a@example.com', password: 'Password123!' })
      ).status,
    ).toBe(401);
    expect(
      (
        await request(untrustedApp)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', '203.0.113.99')
          .send({ email: 'a@example.com', password: 'Password123!' })
      ).status,
    ).toBe(429);

    const trustedApp = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      trustProxy: 1,
      rateLimitConfig: {
        auth: { windowMs: 60_000, limit: 1 },
      },
    });

    expect(
      (
        await request(trustedApp)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', '198.51.100.1')
          .send({ email: 'a@example.com', password: 'Password123!' })
      ).status,
    ).toBe(401);
    expect(
      (
        await request(trustedApp)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', '198.51.100.2')
          .send({ email: 'a@example.com', password: 'Password123!' })
      ).status,
    ).toBe(401);
    expect(
      (
        await request(trustedApp)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', '198.51.100.1')
          .send({ email: 'a@example.com', password: 'Password123!' })
      ).status,
    ).toBe(429);
  });

  it('allows disabling rate limiting explicitly for isolated tests', async () => {
    const app = createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      rateLimitConfig: { enabled: false },
    });

    for (let i = 0; i < 15; i += 1) {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPassword1!' });
      expect(res.status).toBe(401);
    }
  });
});
