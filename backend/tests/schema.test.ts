import { runMigrations } from '../src/db/migrate';
import { createTestDb, type TestDbHandle } from './helpers/testDb';

describe('FR-1 & NFR-10: SQLite schema and migrations', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('creates all 7 canonical tables and 8 required indexes', () => {
    const tables = handle.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all() as Array<{ name: string }>;

    expect(tables.map((t) => t.name)).toEqual([
      'cuisines',
      'dietary_options',
      'restaurant_cuisines',
      'restaurant_dietary_options',
      'restaurants',
      'reviews',
      'users',
    ]);

    const indexes = handle.db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name")
      .all() as Array<{ name: string }>;

    expect(indexes.map((i) => i.name)).toEqual([
      'idx_rc_cuisine_restaurant',
      'idx_rdo_dietary_restaurant',
      'idx_restaurants_delivery_id',
      'idx_restaurants_open_rating',
      'idx_restaurants_price_id',
      'idx_restaurants_rating_id',
      'idx_reviews_restaurant_created',
      'idx_reviews_user',
    ]);
  });

  it('runs migrations idempotently without errors', () => {
    expect(() => runMigrations(handle.db)).not.toThrow();
    expect(() => runMigrations(handle.db)).not.toThrow();
  });

  it('enforces foreign keys on reviews inserts', () => {
    expect(() => {
      handle.db
        .prepare(
          'INSERT INTO reviews (restaurant_id, user_id, rating, comment) VALUES (999, 999, 5, ?)',
        )
        .run('Invalid foreign key test');
    }).toThrow();
  });

  it('enforces CHECK constraints on price_tier, rating, and review comments', () => {
    const insertRestaurant = handle.db.prepare(
      `INSERT INTO restaurants
        (name, short_description, image_url, price_tier, delivery_time_minutes, neighborhood, city)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );

    expect(() =>
      insertRestaurant.run('Bad Tier', 'Desc', 'asset://default', 5, 25, 'Yaba', 'Lagos'),
    ).toThrow();

    const rInfo = insertRestaurant.run(
      'Good Spot',
      'Smoky firewood jollof',
      'asset://jollof',
      2,
      25,
      'Yaba',
      'Lagos',
    );
    const uInfo = handle.db
      .prepare('INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)')
      .run('Tester', 'tester@localbuka.test', 'hashed-pw');

    const insertReview = handle.db.prepare(
      'INSERT INTO reviews (restaurant_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
    );

    expect(() => insertReview.run(rInfo.lastInsertRowid, uInfo.lastInsertRowid, 6, 'Too high')).toThrow();
    expect(() => insertReview.run(rInfo.lastInsertRowid, uInfo.lastInsertRowid, 5, '   ')).toThrow();
  });

  it('enforces case-insensitive unique email and stores UTC ISO-8601 timestamps', () => {
    handle.db
      .prepare('INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)')
      .run('Amina', 'amina@example.com', 'hash-1');

    expect(() => {
      handle.db
        .prepare('INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)')
        .run('Amina Dup', 'AMINA@example.com', 'hash-2');
    }).toThrow();

    const row = handle.db
      .prepare('SELECT created_at FROM users WHERE email = ?')
      .get('amina@example.com') as { created_at: string };

    expect(row.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});
