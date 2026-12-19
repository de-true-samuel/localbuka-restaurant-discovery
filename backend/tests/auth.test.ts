import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { createTestDb, type TestDbHandle } from './helpers/testDb';

const TEST_JWT_SECRET = 'test-only-jwt-secret-at-least-32-characters-long';

describe('FR-8, NFR-1 & NFR-2: auth endpoints and JWT lifecycle', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  function makeApp() {
    return createApp({
      db: handle.db,
      corsOrigins: ['http://localhost:8081'],
      authConfig: {
        jwtSecret: TEST_JWT_SECRET,
        jwtExpiresIn: '1h',
        bcryptCost: 4, // fast test cost; production uses 10
      },
    });
  }

  it('signs up a user, trims displayName, hashes password, and omits password_hash from JSON', async () => {
    const app = makeApp();

    const res = await request(app).post('/api/v1/auth/signup').send({
      displayName: '  Amina Bello  ',
      email: '  Amina@Example.com  ',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({
      displayName: 'Amina Bello',
      email: 'amina@example.com',
    });
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password_hash');

    const dbRow = handle.db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('amina@example.com') as { password_hash: string };
    expect(dbRow.password_hash).not.toBe('StrongPassword123!');
    expect(dbRow.password_hash).toMatch(/^\$2[aby]\$/);

    const decoded = jwt.verify(res.body.token as string, TEST_JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;
    expect(decoded.sub).toBe(String(res.body.user.id));
  });

  it('rejects too-short trimmed displayName and passwords over 72 characters', async () => {
    const app = makeApp();

    const shortName = await request(app).post('/api/v1/auth/signup').send({
      displayName: ' A ',
      email: 'short@example.com',
      password: 'StrongPassword123!',
    });
    expect(shortName.status).toBe(400);
    expect(shortName.body.error.code).toBe('VALIDATION_ERROR');
    expect(shortName.body.error.fieldErrors).toHaveProperty('displayName');

    const longPw = await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Valid Name',
      email: 'longpw@example.com',
      password: 'x'.repeat(73),
    });
    expect(longPw.status).toBe(400);
    expect(longPw.body.error.code).toBe('VALIDATION_ERROR');
    expect(longPw.body.error.fieldErrors).toHaveProperty('password');
  });

  it('returns 409 EMAIL_ALREADY_EXISTS for duplicate email with different casing', async () => {
    const app = makeApp();

    await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Amina Bello',
      email: 'amina@example.com',
      password: 'StrongPassword123!',
    });

    const dup = await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Amina Duplicate',
      email: 'AMINA@example.com',
      password: 'AnotherPassword123!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('returns 200 on valid login and identical generic 401 INVALID_CREDENTIALS on failures', async () => {
    const app = makeApp();

    await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Chidi Okafor',
      email: 'chidi@example.com',
      password: 'CorrectPassword123!',
    });

    const ok = await request(app).post('/api/v1/auth/login').send({
      email: 'CHIDI@example.com',
      password: 'CorrectPassword123!',
    });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe('string');
    expect(ok.body.user.email).toBe('chidi@example.com');

    const wrongPw = await request(app).post('/api/v1/auth/login').send({
      email: 'chidi@example.com',
      password: 'WrongPassword!',
    });
    const unknownEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword!',
    });

    expect(wrongPw.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPw.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPw.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('restores user on GET /api/v1/auth/me and distinguishes UNAUTHORIZED vs TOKEN_EXPIRED', async () => {
    const app = makeApp();

    const signupRes = await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Zainab Musa',
      email: 'zainab@example.com',
      password: 'StrongPassword123!',
    });
    const token = signupRes.body.token as string;
    const userId = signupRes.body.user.id as number;

    const meOk = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meOk.status).toBe(200);
    expect(meOk.body.user.id).toBe(userId);
    expect(meOk.body.user.email).toBe('zainab@example.com');

    const missing = await request(app).get('/api/v1/auth/me');
    expect(missing.status).toBe(401);
    expect(missing.body.error.code).toBe('UNAUTHORIZED');

    const expiredToken = jwt.sign({ sub: String(userId) }, TEST_JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');

    const wrongSecretToken = jwt.sign({ sub: String(userId) }, 'different-secret-that-is-32-chars!!', {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const tamperedRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${wrongSecretToken}`);
    expect(tamperedRes.status).toBe(401);
    expect(tamperedRes.body.error.code).toBe('UNAUTHORIZED');

    const malformedRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Basic abc123');
    expect(malformedRes.status).toBe(401);
    expect(malformedRes.body.error.code).toBe('UNAUTHORIZED');
  });
});
