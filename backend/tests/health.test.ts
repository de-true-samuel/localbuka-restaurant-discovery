import request from 'supertest';
import { createApp } from '../src/app';
import { createTestDb, type TestDbHandle } from './helpers/testDb';

describe('FR-2 & FR-10: health endpoint, requestId, and error envelope', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createTestDb();
  });

  afterEach(() => {
    if (handle.db.open) {
      handle.close();
    }
  });

  it('returns 200 ok with database connected and X-Request-Id header', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(res.headers['x-request-id']).toMatch(/^req_[a-f0-9]+$/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 503 when database is unavailable', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });
    handle.close();

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('error');
    expect(res.body.database).toBe('disconnected');
  });

  it('returns uniform 404 NOT_FOUND envelope for unknown routes', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/does-not-exist').set('X-Request-Id', 'req_custom1');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found',
        requestId: 'req_custom1',
      },
    });
  });

  it('returns uniform 400 INVALID_JSON envelope for malformed JSON body', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
    expect(res.body.error.message).toBe('Request body must be valid JSON');
    expect(res.body.error.requestId).toMatch(/^req_[a-f0-9]+$/);
  });

  it('allows valid CORS origin and omits CORS header for disallowed origin', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const allowed = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:8081');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:8081');

    const blocked = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('returns friendly JSON welcome payload on GET / pointing to key API endpoints', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      name: 'LocalBuka Restaurant Discovery API',
      status: 'ok',
      version: 'v1',
      endpoints: {
        health: '/api/v1/health',
        filters: '/api/v1/filters',
        restaurants: '/api/v1/restaurants',
      },
    });
  });
});
