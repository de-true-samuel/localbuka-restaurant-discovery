import request from 'supertest';
import { createApp } from '../src/app';
import { SEED_RESTAURANTS } from '../src/db/seedData';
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

describe('FR-4, FR-5, FR-6 & NFR-3: search, combined filters, sort & keyset cursor', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('searches case-insensitively across name, cuisine name, and short_description only', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    // Matches restaurant name
    const byName = await request(app).get('/api/v1/restaurants?q=iya%20risi&limit=50');
    expect(byName.status).toBe(200);
    expect(byName.body.data.map((r: RestaurantSummary) => r.name)).toEqual(['Iya Risi Bodija']);

    // Matches cuisine name (multi-word)
    const byCuisine = await request(app).get('/api/v1/restaurants?q=suya%20and%20grill&limit=50');
    expect(byCuisine.status).toBe(200);
    expect(byCuisine.body.data.length).toBeGreaterThanOrEqual(6);
    for (const item of byCuisine.body.data as RestaurantSummary[]) {
      expect(
        item.name.toLowerCase().includes('suya and grill') ||
          item.shortDescription.toLowerCase().includes('suya and grill') ||
          item.cuisines.some((c) => c.toLowerCase().includes('suya and grill')),
      ).toBe(true);
    }

    // Matches short_description ONLY (keyword absent from name & cuisine)
    const byDesc = await request(app).get('/api/v1/restaurants?q=smoky%20firewood&limit=50');
    expect(byDesc.status).toBe(200);
    expect(byDesc.body.data).toHaveLength(1);
    expect(byDesc.body.data[0].name).toBe('Buka Express Yaba');

    // Also verify another description-only keyword
    const byClaypot = await request(app).get('/api/v1/restaurants?q=claypot&limit=50');
    expect(byClaypot.status).toBe(200);
    expect(byClaypot.body.data).toHaveLength(1);
    expect(byClaypot.body.data[0].name).toBe('Heritage Table Bodija');

    // Does NOT match neighborhood/city alone (e.g. Gwarinpa without appearing in name/desc/cuisine)
    const byCity = await request(app).get('/api/v1/restaurants?q=port%20harcourt&limit=50');
    expect(byCity.status).toBe(200);
    // Only restaurants that literally mention "port harcourt" in name/desc/cuisine match (not all PH rows)
    expect(byCity.body.data.length).toBeLessThan(3);
  });

  it('escapes SQL LIKE wildcard characters literally (%, _, \\)', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    for (const ch of ['%', '_', '\\']) {
      const res = await request(app).get(`/api/v1/restaurants?q=${encodeURIComponent(ch)}&limit=50`);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    }
  });

  it('supports OR union within multi-value cuisine/dietary and AND intersection across categories', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const unionRes = await request(app).get(
      '/api/v1/restaurants?cuisine=jollof,suya-and-grill&limit=50',
    );
    expect(unionRes.status).toBe(200);
    const ids = (unionRes.body.data as RestaurantSummary[]).map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length); // deduplicated
    for (const item of unionRes.body.data as RestaurantSummary[]) {
      const matchesCuisine = item.cuisines.some(
        (c) => c === 'Jollof' || c === 'Suya and Grill',
      );
      expect(matchesCuisine).toBe(true);
    }

    const dietaryUnionRes = await request(app).get(
      '/api/v1/restaurants?dietary=vegan,vegetarian&limit=50',
    );
    expect(dietaryUnionRes.status).toBe(200);
    expect(dietaryUnionRes.body.data.length).toBeGreaterThanOrEqual(5);
    for (const item of dietaryUnionRes.body.data as RestaurantSummary[]) {
      expect(
        item.dietaryOptions.some((d) => d === 'Vegan' || d === 'Vegetarian'),
      ).toBe(true);
    }

    const comboRes = await request(app).get(
      '/api/v1/restaurants?cuisine=nigerian&priceTier=2&minRating=4.0&dietary=halal&openNow=true&limit=50',
    );
    expect(comboRes.status).toBe(200);
    expect(comboRes.body.data.length).toBeGreaterThanOrEqual(1);
    for (const item of comboRes.body.data as RestaurantSummary[]) {
      expect(item.cuisines).toContain('Nigerian');
      expect(item.priceTier).toBe(2);
      expect(item.rating).toBeGreaterThanOrEqual(4.0);
      expect(item.dietaryOptions).toContain('Halal');
      expect(item.isOpenNow).toBe(true);
    }

    const expectedClosedCount = SEED_RESTAURANTS.filter((r) => !r.isOpenNow).length;
    const closedRes = await request(app).get('/api/v1/restaurants?openNow=false&limit=50');
    expect(closedRes.status).toBe(200);
    expect(closedRes.body.data.length).toBe(expectedClosedCount);
    expect(expectedClosedCount).toBeGreaterThanOrEqual(10);
    for (const item of closedRes.body.data as RestaurantSummary[]) {
      expect(item.isOpenNow).toBe(false);
    }
  });

  it('orders all 6 sort/order combinations strictly with id ASC tie-breaking', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const cases: Array<[string, (a: RestaurantSummary, b: RestaurantSummary) => boolean]> = [
      ['sort=rating&order=desc', (a, b) => a.rating > b.rating || (a.rating === b.rating && a.id < b.id)],
      ['sort=rating&order=asc', (a, b) => a.rating < b.rating || (a.rating === b.rating && a.id < b.id)],
      [
        'sort=deliveryTime&order=asc',
        (a, b) =>
          a.deliveryTimeMinutes < b.deliveryTimeMinutes ||
          (a.deliveryTimeMinutes === b.deliveryTimeMinutes && a.id < b.id),
      ],
      [
        'sort=deliveryTime&order=desc',
        (a, b) =>
          a.deliveryTimeMinutes > b.deliveryTimeMinutes ||
          (a.deliveryTimeMinutes === b.deliveryTimeMinutes && a.id < b.id),
      ],
      ['sort=price&order=asc', (a, b) => a.priceTier < b.priceTier || (a.priceTier === b.priceTier && a.id < b.id)],
      ['sort=price&order=desc', (a, b) => a.priceTier > b.priceTier || (a.priceTier === b.priceTier && a.id < b.id)],
    ];

    for (const [qs, comparator] of cases) {
      const res = await request(app).get(`/api/v1/restaurants?${qs}&limit=50`);
      expect(res.status).toBe(200);
      const data = res.body.data as RestaurantSummary[];
      for (let i = 1; i < data.length; i += 1) {
        expect(comparator(data[i - 1], data[i])).toBe(true);
      }
      if (qs === 'sort=rating&order=asc') {
        expect(data[0].rating).toBe(0.0);
        expect(data[0].reviewCount).toBe(0);
      }
    }
  });

  it('traverses all 55 restaurants via keyset cursor at limit=5 with zero duplicates or skips', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const seenIds: number[] = [];
    let cursor: string | null = null;
    let pages = 0;

    do {
      const qs = cursor
        ? `?sort=rating&order=desc&limit=5&cursor=${encodeURIComponent(cursor)}`
        : '?sort=rating&order=desc&limit=5';
      const res = await request(app).get(`/api/v1/restaurants${qs}`);
      expect(res.status).toBe(200);
      const body = res.body as PaginatedResponse<RestaurantSummary>;
      seenIds.push(...body.data.map((r) => r.id));
      cursor = body.pageInfo.nextCursor;
      pages += 1;

      if (pages > 15) {
        throw new Error('Cursor pagination looped unexpectedly');
      }
    } while (cursor !== null);

    expect(pages).toBe(11);
    expect(seenIds).toHaveLength(55);
    expect(new Set(seenIds).size).toBe(55);
  });

  it('accepts cursor with reordered canonical filters and rejects tampered/mismatched cursors', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const first = await request(app).get('/api/v1/restaurants?cuisine=jollof,swallow&limit=5');
    expect(first.status).toBe(200);
    const nextCursor = first.body.pageInfo.nextCursor as string;
    expect(typeof nextCursor).toBe('string');

    // Reordered query params share identical canonical filterHash
    const reordered = await request(app).get(
      `/api/v1/restaurants?cuisine=swallow,jollof&limit=5&cursor=${encodeURIComponent(nextCursor)}`,
    );
    expect(reordered.status).toBe(200);

    // Malformed cursor
    const badCursor = await request(app).get('/api/v1/restaurants?cursor=not-a-valid-cursor');
    expect(badCursor.status).toBe(400);
    expect(badCursor.body.error.code).toBe('INVALID_CURSOR');

    // Cursor reused with different sort
    const wrongSort = await request(app).get(
      `/api/v1/restaurants?cuisine=jollof,swallow&sort=deliveryTime&cursor=${encodeURIComponent(nextCursor)}`,
    );
    expect(wrongSort.status).toBe(400);
    expect(wrongSort.body.error.code).toBe('INVALID_CURSOR');

    // Cursor reused with different filter
    const wrongFilter = await request(app).get(
      `/api/v1/restaurants?cuisine=jollof&cursor=${encodeURIComponent(nextCursor)}`,
    );
    expect(wrongFilter.status).toBe(400);
    expect(wrongFilter.body.error.code).toBe('INVALID_CURSOR');
  });
});

describe('FR-7: GET /api/v1/restaurants/:id and /reviews', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('returns full restaurant detail DTO with createdAt, latitude, and longitude', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const res = await request(app).get('/api/v1/restaurants/1');
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(1);
    expect(res.body.name).toBe('Buka Express Yaba');
    expect(res.body).toHaveProperty('createdAt');
    expect(res.body).toHaveProperty('latitude');
    expect(res.body).toHaveProperty('longitude');
    expect(res.body).not.toHaveProperty('short_description');
  });

  it('rejects invalid restaurant IDs with 400 and missing IDs with 404', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    for (const badId of ['abc', '0', '-1']) {
      const res = await request(app).get(`/api/v1/restaurants/${badId}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const missing = await request(app).get('/api/v1/restaurants/999999');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('RESTAURANT_NOT_FOUND');

    const missingReviews = await request(app).get('/api/v1/restaurants/999999/reviews');
    expect(missingReviews.status).toBe(404);
    expect(missingReviews.body.error.code).toBe('RESTAURANT_NOT_FOUND');
  });

  it('returns newest-first paginated reviews without leaking email or passwordHash', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    // Restaurant 9 (Bole Alley PH) has 3 seeded reviews
    const page1 = await request(app).get('/api/v1/restaurants/9/reviews?limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.pageInfo.hasMore).toBe(true);
    expect(typeof page1.body.pageInfo.nextCursor).toBe('string');

    for (const review of page1.body.data as Array<Record<string, unknown>>) {
      const author = review.author as Record<string, unknown>;
      expect(Object.keys(author).sort()).toEqual(['displayName', 'id']);
      expect(author).not.toHaveProperty('email');
      expect(author).not.toHaveProperty('passwordHash');
    }

    const page2 = await request(app).get(
      `/api/v1/restaurants/9/reviews?limit=2&cursor=${encodeURIComponent(page1.body.pageInfo.nextCursor as string)}`,
    );
    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.pageInfo.hasMore).toBe(false);
    expect(page2.body.pageInfo.nextCursor).toBeNull();

    const allReviews = [...page1.body.data, ...page2.body.data] as Array<{
      id: number;
      createdAt: string;
    }>;
    expect(new Set(allReviews.map((r) => r.id)).size).toBe(3);
    for (let i = 1; i < allReviews.length; i += 1) {
      expect(allReviews[i - 1].createdAt >= allReviews[i].createdAt).toBe(true);
    }

    const badCursor = await request(app).get('/api/v1/restaurants/9/reviews?cursor=bad!');
    expect(badCursor.status).toBe(400);
    expect(badCursor.body.error.code).toBe('INVALID_CURSOR');
  });

  it('returns empty page for a zero-review restaurant', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    // Chin-Chin Bakehouse (id 14) has 0 reviews
    const res = await request(app).get('/api/v1/restaurants/14/reviews');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      pageInfo: { nextCursor: null, hasMore: false, limit: 20 },
    });
  });
});

describe('FR-B4: distance sort, lat/lng validation, null coords & cursor pagination', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createSeededTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('rejects missing, partial, empty, NaN, and out-of-range lat/lng values', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    const invalidQueries = [
      '?sort=distance',
      '?sort=distance&lat=6.4474',
      '?sort=distance&lng=3.4723',
      '?sort=distance&lat=&lng=3.4723',
      '?sort=distance&lat=91&lng=3.4723',
      '?sort=distance&lat=6.4474&lng=181',
      '?sort=distance&lat=abc&lng=3.4723',
      '?sort=rating&lat=6.4474',
    ];

    for (const qs of invalidQueries) {
      const res = await request(app).get(`/api/v1/restaurants${qs}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.fieldErrors).toBeDefined();
    }
  });

  it('orders ASC/DESC by distanceKm with id ASC tie-breaking and places null coordinates last', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });

    // Force one restaurant to have null coords to prove null-last handling.
    handle.db.prepare('UPDATE restaurants SET latitude = NULL, longitude = NULL WHERE id = 1').run();

    const ascRes = await request(app).get(
      '/api/v1/restaurants?sort=distance&order=asc&lat=6.4474&lng=3.4723&limit=50',
    );
    expect(ascRes.status).toBe(200);
    const ascRows = ascRes.body.data as Array<{ id: number; distanceKm: number | null }>;
    for (let i = 1; i < ascRows.length; i += 1) {
      const prev = ascRows[i - 1];
      const curr = ascRows[i];
      if (prev.distanceKm === null) {
        expect(curr.distanceKm).toBeNull();
        expect(curr.id).toBeGreaterThan(prev.id);
      } else if (curr.distanceKm !== null) {
        expect(curr.distanceKm).toBeGreaterThanOrEqual(prev.distanceKm);
        if (curr.distanceKm === prev.distanceKm) {
          expect(curr.id).toBeGreaterThan(prev.id);
        }
      }
    }

    // Confirm restaurant 1 (null coords) appears strictly at the end on both asc and desc
    const ascPage2 = await request(app).get(
      `/api/v1/restaurants?sort=distance&order=asc&lat=6.4474&lng=3.4723&limit=50&cursor=${encodeURIComponent(ascRes.body.pageInfo.nextCursor as string)}`,
    );
    expect(ascPage2.status).toBe(200);
    const ascPage2Rows = ascPage2.body.data as Array<{ id: number; distanceKm: number | null }>;
    expect(ascPage2Rows[ascPage2Rows.length - 1]).toMatchObject({ id: 1, distanceKm: null });

    const descRes = await request(app).get(
      '/api/v1/restaurants?sort=distance&order=desc&lat=6.4474&lng=3.4723&limit=50',
    );
    expect(descRes.status).toBe(200);
    const descRows = descRes.body.data as Array<{ id: number; distanceKm: number | null }>;
    expect(descRows[0].distanceKm).not.toBeNull();
    const descPage2 = await request(app).get(
      `/api/v1/restaurants?sort=distance&order=desc&lat=6.4474&lng=3.4723&limit=50&cursor=${encodeURIComponent(descRes.body.pageInfo.nextCursor as string)}`,
    );
    expect(descPage2.status).toBe(200);
    const descPage2Rows = descPage2.body.data as Array<{ id: number; distanceKm: number | null }>;
    expect(descPage2Rows[descPage2Rows.length - 1]).toMatchObject({ id: 1, distanceKm: null });
  });

  it('traverses all 55 restaurants via distance cursor with 4-decimal hash stability', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });
    handle.db.prepare('UPDATE restaurants SET latitude = NULL, longitude = NULL WHERE id = 1').run();

    const seenIds: number[] = [];
    let cursor: string | null = null;
    let pages = 0;

    do {
      const qs = cursor
        ? `?sort=distance&lat=6.44741&lng=3.47231&limit=10&cursor=${encodeURIComponent(cursor)}`
        : '?sort=distance&lat=6.44742&lng=3.47232&limit=10';
      const res = await request(app).get(`/api/v1/restaurants${qs}`);
      expect(res.status).toBe(200);
      for (const row of res.body.data as Array<{ id: number }>) {
        seenIds.push(row.id);
      }
      cursor = res.body.pageInfo.nextCursor as string | null;
      pages += 1;
      if (pages === 1 && cursor) {
        // Significantly different coordinates must invalidate the cursor.
        const mismatch = await request(app).get(
          `/api/v1/restaurants?sort=distance&lat=9.0765&lng=7.4754&limit=10&cursor=${encodeURIComponent(cursor)}`,
        );
        expect(mismatch.status).toBe(400);
        expect(mismatch.body.error.code).toBe('INVALID_CURSOR');
      }
    } while (cursor);

    expect(seenIds).toHaveLength(55);
    expect(new Set(seenIds).size).toBe(55);
    expect(seenIds[seenIds.length - 1]).toBe(1);
  });

  it('includes optional distanceKm on non-distance sorts when valid lat/lng are provided', async () => {
    const app = createApp({ db: handle.db, corsOrigins: ['http://localhost:8081'] });
    const res = await request(app).get(
      '/api/v1/restaurants?sort=rating&lat=6.4474&lng=3.4723&limit=5',
    );
    expect(res.status).toBe(200);
    for (const row of res.body.data as Array<{ distanceKm?: number | null }>) {
      expect(typeof row.distanceKm).toBe('number');
    }
  });
});
