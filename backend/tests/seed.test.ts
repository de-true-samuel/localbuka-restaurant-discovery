import bcrypt from 'bcryptjs';
import { seedDatabase } from '../src/db/seed';
import {
  createTestDb,
  TEST_DEMO_USER_EMAIL,
  TEST_DEMO_USER_PASSWORD,
  type TestDbHandle,
} from './helpers/testDb';

describe('FR-1 & NFR-1: idempotent database seeding', () => {
  let handle: TestDbHandle;

  beforeEach(() => {
    handle = createTestDb();
  });

  afterEach(() => {
    handle.close();
  });

  it('seeds 55 restaurants, 7 cuisines, 6 dietary options, and 3 users idempotently', () => {
    const first = seedDatabase(handle.db, {
      demoUserEmail: TEST_DEMO_USER_EMAIL,
      demoUserPassword: TEST_DEMO_USER_PASSWORD,
      bcryptCost: 4,
    });
    const second = seedDatabase(handle.db, {
      demoUserEmail: TEST_DEMO_USER_EMAIL,
      demoUserPassword: TEST_DEMO_USER_PASSWORD,
      bcryptCost: 4,
    });

    expect(first.restaurants).toBe(55);
    expect(first.cuisines).toBe(7);
    expect(first.dietaryOptions).toBe(6);
    expect(first.users).toBe(3);
    expect(first.reviews).toBeGreaterThan(80);
    expect(second).toEqual(first);
  });

  it('hashes all reviewer passwords with bcrypt and never stores plaintext', () => {
    seedDatabase(handle.db, {
      demoUserEmail: TEST_DEMO_USER_EMAIL,
      demoUserPassword: TEST_DEMO_USER_PASSWORD,
      bcryptCost: 4,
    });

    const users = handle.db
      .prepare('SELECT email, password_hash FROM users')
      .all() as Array<{ email: string; password_hash: string }>;

    expect(users).toHaveLength(3);
    for (const user of users) {
      expect(user.password_hash).not.toBe(TEST_DEMO_USER_PASSWORD);
      expect(user.password_hash).toMatch(/^\$2[aby]\$/);
    }

    const demoUser = users.find((u) => u.email === TEST_DEMO_USER_EMAIL);
    expect(demoUser).toBeDefined();
    expect(bcrypt.compareSync(TEST_DEMO_USER_PASSWORD, demoUser!.password_hash)).toBe(true);
  });

  it('derives rating and review_count strictly from actual reviews rows', () => {
    seedDatabase(handle.db, {
      demoUserEmail: TEST_DEMO_USER_EMAIL,
      demoUserPassword: TEST_DEMO_USER_PASSWORD,
      bcryptCost: 4,
    });

    const mismatches = handle.db
      .prepare(
        `SELECT r.id, r.name, r.rating, r.review_count,
                COUNT(rv.id) AS actual_count,
                ROUND(COALESCE(AVG(rv.rating), 0.0), 1) AS actual_rating
         FROM restaurants r
         LEFT JOIN reviews rv ON rv.restaurant_id = r.id
         GROUP BY r.id
         HAVING r.review_count != actual_count OR r.rating != actual_rating`,
      )
      .all();

    expect(mismatches).toEqual([]);

    const zeroReviewRows = handle.db
      .prepare('SELECT COUNT(*) AS count FROM restaurants WHERE review_count = 0 AND rating = 0.0')
      .get() as { count: number };
    expect(zeroReviewRows.count).toBe(4);
  });
});
