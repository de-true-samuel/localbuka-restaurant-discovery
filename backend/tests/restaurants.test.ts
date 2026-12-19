import request from 'supertest';
import { createApp } from '../src/app';
import { createSeededTestDb, type TestDbHandle } from './helpers/testDb';
import type {
  FilterOptionsResponse,
  PaginatedResponse,
  RestaurantSummary,
} from '../src/types/api';
import { parseRestaurantListQuery } from '../src/validators/restaurants.schema';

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

describe('FR-3: GET /api/v1/filters', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('returns seeded cuisines, dietary options, and 4 Naira price tiers', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/filters');

    expect(res.status).toBe(200);
    const body = res.body as FilterOptionsResponse;
    expect(body.cuisines).toHaveLength(7);
    expect(body.dietaryOptions).toHaveLength(6);
    expect(body.priceTiers).toEqual([
      { tier: 1, label: '₦500–₦1,500', shortLabel: '₦' },
      { tier: 2, label: '₦1,500–₦4,000', shortLabel: '₦₦' },
      { tier: 3, label: '₦4,000–₦8,000', shortLabel: '₦₦₦' },
      { tier: 4, label: '₦8,000+', shortLabel: '₦₦₦₦' },
    ]);
  });
});

describe('FR-4, FR-5 & FR-10: restaurant query validation & canonicalization', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('canonicalizes comma-separated and repeated filter arrays identically', () => {
    const a = parseRestaurantListQuery({ cuisine: 'swallow,jollof', priceTier: '2,1,2' });
    const b = parseRestaurantListQuery({ cuisine: ['Jollof', 'Swallow'], priceTier: ['1', '2'] });
    expect(a.cuisines).toEqual(['jollof', 'swallow']);
    expect(b.cuisines).toEqual(['jollof', 'swallow']);
    expect(a.priceTiers).toEqual([1, 2]);
    expect(b.priceTiers).toEqual([1, 2]);
    expect(parseRestaurantListQuery({ q: '   ' }).q).toBeUndefined();
    expect(parseRestaurantListQuery({ sort: 'deliveryTime' }).order).toBe('asc');
    expect(parseRestaurantListQuery({ sort: 'rating' }).order).toBe('desc');
  });

  it.each([
    ['?openNow=maybe', 'openNow'],
    ['?openNow=1', 'openNow'],
    ['?openNow=', 'openNow'],
    ['?priceTier=5', 'priceTier'],
    ['?priceTier=1,abc', 'priceTier'],
    ['?minRating=6', 'minRating'],
    ['?minRating=-1', 'minRating'],
    ['?minRating=', 'minRating'],
    ['?limit=0', 'limit'],
    ['?limit=999', 'limit'],
    ['?sort=popular', 'sort'],
    ['?order=up', 'order'],
    [`?q=${'a'.repeat(101)}`, 'q'],
  ])('rejects invalid query %s with 400 VALIDATION_ERROR and fieldErrors.%s', async (qs, field) => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get(`/api/v1/restaurants${qs}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fieldErrors).toHaveProperty(field);
    expect(res.body.error.requestId).toMatch(/^req_[a-f0-9]+$/);
  });

  it('respects valid limit query parameter', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/restaurants?limit=5');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.pageInfo.limit).toBe(5);
  });
});
