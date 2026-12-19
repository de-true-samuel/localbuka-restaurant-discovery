import request from 'supertest';
import { createApp } from '../src/app';
import { createSeededTestDb, type TestDbHandle } from './helpers/testDb';
import type { PaginatedResponse, RestaurantSummary } from '../src/types/api';

describe('FR-6 & NFR-3: GET /api/v1/restaurants (basic list slice)', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('returns default page of 12 restaurants mapped to camelCase DTOs sorted by rating DESC, id ASC', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/restaurants');

    expect(res.status).toBe(200);
    const body = res.body as PaginatedResponse<RestaurantSummary>;
    expect(body.data).toHaveLength(12);
    expect(body.pageInfo.limit).toBe(12);
    expect(body.pageInfo.hasMore).toBe(true);

    // Assert strict camelCase mapping (zero leaked snake_case columns)
    const firstRaw = res.body.data[0] as Record<string, unknown>;
    expect(firstRaw).not.toHaveProperty('short_description');
    expect(firstRaw).not.toHaveProperty('image_url');
    expect(firstRaw).not.toHaveProperty('price_tier');
    expect(firstRaw).not.toHaveProperty('review_count');
    expect(firstRaw).not.toHaveProperty('delivery_time_minutes');
    expect(firstRaw).not.toHaveProperty('is_open_now');

    const first = body.data[0];
    expect(typeof first.isOpenNow).toBe('boolean');
    expect(Array.isArray(first.cuisines)).toBe(true);
    expect(first.cuisines.length).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(first.dietaryOptions)).toBe(true);
    expect(first.imageUrl).toMatch(/^asset:\/\//);

    // Verify rating DESC, id ASC ordering across returned items
    for (let i = 1; i < body.data.length; i += 1) {
      const prev = body.data[i - 1];
      const curr = body.data[i];
      const validOrder =
        prev.rating > curr.rating || (prev.rating === curr.rating && prev.id < curr.id);
      expect(validOrder).toBe(true);
    }
  });
});
