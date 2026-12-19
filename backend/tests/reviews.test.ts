import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { createSeededTestDb, type TestDbHandle } from './helpers/testDb';

const TEST_JWT_SECRET = 'test-only-jwt-secret-at-least-32-characters-long';

describe('FR-9 & NFR-3: POST /api/v1/restaurants/:id/reviews', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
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
        bcryptCost: 4,
      },
    });
  }

  async function signupUser(app: ReturnType<typeof makeApp>, email = 'reviewer@example.com') {
    const res = await request(app).post('/api/v1/auth/signup').send({
      displayName: 'Tola Adeyemi',
      email,
      password: 'StrongPassword123!',
    });
    expect(res.status).toBe(201);
    return {
      token: res.body.token as string,
      userId: res.body.user.id as number,
    };
  }

  it('rejects unauthenticated and expired-token submissions', async () => {
    const app = makeApp();

    const unauth = await request(app)
      .post('/api/v1/restaurants/1/reviews')
      .send({ rating: 5, comment: 'Awesome food!' });
    expect(unauth.status).toBe(401);
    expect(unauth.body.error.code).toBe('UNAUTHORIZED');

    const expired = jwt.sign({ sub: '1' }, TEST_JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: -5,
    });
    const expiredRes = await request(app)
      .post('/api/v1/restaurants/1/reviews')
      .set('Authorization', `Bearer ${expired}`)
      .send({ rating: 5, comment: 'Awesome food!' });
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('ignores spoofed userId/author/createdAt and binds review strictly to JWT sub', async () => {
    const app = makeApp();
    const { token, userId } = await signupUser(app, 'spoofcheck@example.com');

    const res = await request(app)
      .post('/api/v1/restaurants/1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        rating: 5,
        comment: 'Delicious smoky rice!',
        userId: 1,
        author: { id: 1, displayName: 'Fake User' },
        createdAt: '2020-01-01T00:00:00.000Z',
      });

    expect(res.status).toBe(201);
    expect(res.body.review.author.id).toBe(userId);
    expect(res.body.review.author.displayName).toBe('Tola Adeyemi');
    expect(res.body.review.author).not.toHaveProperty('email');
    expect(res.body.review.createdAt).not.toBe('2020-01-01T00:00:00.000Z');
  });

  it.each([
    [{ rating: 0, comment: 'Too low' }, 'rating'],
    [{ rating: 6, comment: 'Too high' }, 'rating'],
    [{ rating: 3.5, comment: 'Decimal rating' }, 'rating'],
    [{ comment: 'Missing rating' }, 'rating'],
    [{ rating: 4, comment: '   ' }, 'comment'],
    [{ rating: 4, comment: '' }, 'comment'],
    [{ rating: 4, comment: 'a'.repeat(1001) }, 'comment'],
  ])('rejects invalid review payload %o with 400 VALIDATION_ERROR (%s)', async (body, field) => {
    const app = makeApp();
    const { token } = await signupUser(app, `${field}-${Math.random()}@example.com`);

    const res = await request(app)
      .post('/api/v1/restaurants/1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fieldErrors).toHaveProperty(field);
  });

  it('returns 404 RESTAURANT_NOT_FOUND for nonexistent restaurant', async () => {
    const app = makeApp();
    const { token } = await signupUser(app);

    const res = await request(app)
      .post('/api/v1/restaurants/999999/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 5, comment: 'Where is this?' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('RESTAURANT_NOT_FOUND');

    const badIdRes = await request(app)
      .post('/api/v1/restaurants/abc/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 5, comment: 'Invalid ID' });

    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('persists reviews and atomically recomputes rating and review_count', async () => {
    const app = makeApp();
    const { token, userId } = await signupUser(app, 'atomic@example.com');

    // Chin-Chin Bakehouse (id 14) starts with 0 reviews / 0.0 rating
    const first = await request(app)
      .post('/api/v1/restaurants/14/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 4, comment: 'Crunchy and fresh chin-chin!' });

    expect(first.status).toBe(201);
    expect(first.body.review).toMatchObject({
      restaurantId: 14,
      rating: 4,
      comment: 'Crunchy and fresh chin-chin!',
      author: { id: userId, displayName: 'Tola Adeyemi' },
    });
    expect(first.body.restaurantSummary).toEqual({
      id: 14,
      rating: 4,
      reviewCount: 1,
    });

    const second = await request(app)
      .post('/api/v1/restaurants/14/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 5, comment: 'Ordered again, even better!' });

    expect(second.status).toBe(201);
    expect(second.body.restaurantSummary).toEqual({
      id: 14,
      rating: 4.5,
      reviewCount: 2,
    });

    const detail = await request(app).get('/api/v1/restaurants/14');
    expect(detail.status).toBe(200);
    expect(detail.body.rating).toBe(4.5);
    expect(detail.body.reviewCount).toBe(2);
  });
});
