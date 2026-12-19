import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env, requireDemoUserPassword } from '../config/env';
import { closeDb, getDb, type SqliteDatabase } from './connection';
import { runMigrations } from './migrate';
import {
  CUISINES,
  DIETARY_OPTIONS,
  REVIEWER_PROFILES,
  SEED_RESTAURANTS,
  type ReviewerKey,
} from './seedData';
import { logger } from '../utils/logger';

const BCRYPT_COST = 10;

export interface SeedOptions {
  demoUserEmail: string;
  demoUserPassword: string;
  bcryptCost?: number;
}

export interface SeedSummary {
  restaurants: number;
  cuisines: number;
  dietaryOptions: number;
  users: number;
  reviews: number;
}

export function seedDatabase(db: SqliteDatabase, options: SeedOptions): SeedSummary {
  const cost = options.bcryptCost ?? BCRYPT_COST;
  const demoEmail = options.demoUserEmail.trim().toLowerCase();

  // Pre-hash passwords outside the SQLite write transaction to keep the lock short.
  const passwordHashes = new Map<ReviewerKey, string>();
  for (const profile of REVIEWER_PROFILES) {
    const plain =
      profile.key === 'demo'
        ? options.demoUserPassword
        : crypto.randomBytes(24).toString('hex');
    passwordHashes.set(profile.key, bcrypt.hashSync(plain, cost));
  }

  const insertCuisine = db.prepare(
    'INSERT OR IGNORE INTO cuisines (name, slug) VALUES (?, ?)',
  );
  const selectCuisineId = db.prepare('SELECT id FROM cuisines WHERE slug = ?');

  const insertDietary = db.prepare(
    'INSERT OR IGNORE INTO dietary_options (name, slug) VALUES (?, ?)',
  );
  const selectDietaryId = db.prepare('SELECT id FROM dietary_options WHERE slug = ?');

  const insertUser = db.prepare(
    'INSERT OR IGNORE INTO users (display_name, email, password_hash) VALUES (?, ?, ?)',
  );
  const selectUserId = db.prepare('SELECT id FROM users WHERE email = ?');

  const selectRestaurantId = db.prepare('SELECT id FROM restaurants WHERE name = ?');
  const insertRestaurant = db.prepare(
    `INSERT INTO restaurants
      (name, short_description, image_url, price_tier, rating, review_count, delivery_time_minutes, is_open_now, neighborhood, city, latitude, longitude)
     VALUES (?, ?, ?, ?, 0.0, 0, ?, ?, ?, ?, ?, ?)`,
  );
  const insertRestaurantCuisine = db.prepare(
    'INSERT OR IGNORE INTO restaurant_cuisines (restaurant_id, cuisine_id) VALUES (?, ?)',
  );
  const insertRestaurantDietary = db.prepare(
    'INSERT OR IGNORE INTO restaurant_dietary_options (restaurant_id, dietary_option_id) VALUES (?, ?)',
  );
  const insertReview = db.prepare(
    `INSERT INTO reviews (restaurant_id, user_id, rating, comment, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const backfillCoordinates = db.prepare(
    `UPDATE restaurants
     SET latitude = ?, longitude = ?
     WHERE id = ? AND (latitude IS NULL OR longitude IS NULL)`,
  );
  const updateRestaurantAggregates = db.prepare(
    `UPDATE restaurants
     SET
       review_count = (SELECT COUNT(*) FROM reviews WHERE restaurant_id = ?),
       rating = ROUND(COALESCE((SELECT AVG(rating) FROM reviews WHERE restaurant_id = ?), 0.0), 1)
     WHERE id = ?`,
  );

  const runSeedTx = db.transaction(() => {
    const cuisineIds = new Map<string, number>();
    for (const cuisine of CUISINES) {
      insertCuisine.run(cuisine.name, cuisine.slug);
      const row = selectCuisineId.get(cuisine.slug) as { id: number };
      cuisineIds.set(cuisine.slug, row.id);
    }

    const dietaryIds = new Map<string, number>();
    for (const option of DIETARY_OPTIONS) {
      insertDietary.run(option.name, option.slug);
      const row = selectDietaryId.get(option.slug) as { id: number };
      dietaryIds.set(option.slug, row.id);
    }

    const userIds = new Map<ReviewerKey, number>();
    for (const profile of REVIEWER_PROFILES) {
      const email = profile.key === 'demo' ? demoEmail : profile.email.toLowerCase();
      insertUser.run(profile.displayName, email, passwordHashes.get(profile.key)!);
      const row = selectUserId.get(email) as { id: number };
      userIds.set(profile.key, row.id);
    }

    for (const rest of SEED_RESTAURANTS) {
      const existing = selectRestaurantId.get(rest.name) as { id: number } | undefined;
      if (existing) {
        if (rest.latitude !== null && rest.longitude !== null) {
          backfillCoordinates.run(rest.latitude, rest.longitude, existing.id);
        }
        updateRestaurantAggregates.run(existing.id, existing.id, existing.id);
        continue;
      }

      const info = insertRestaurant.run(
        rest.name,
        rest.shortDescription,
        rest.imageUrl,
        rest.priceTier,
        rest.deliveryTimeMinutes,
        rest.isOpenNow ? 1 : 0,
        rest.neighborhood,
        rest.city,
        rest.latitude,
        rest.longitude,
      );
      const restaurantId = Number(info.lastInsertRowid);

      for (const cuisineSlug of rest.cuisines) {
        const cuisineId = cuisineIds.get(cuisineSlug);
        if (!cuisineId) {
          throw new Error(`Unknown cuisine slug in seed data: ${cuisineSlug}`);
        }
        insertRestaurantCuisine.run(restaurantId, cuisineId);
      }

      for (const dietarySlug of rest.dietaryOptions) {
        const dietaryId = dietaryIds.get(dietarySlug);
        if (!dietaryId) {
          throw new Error(`Unknown dietary slug in seed data: ${dietarySlug}`);
        }
        insertRestaurantDietary.run(restaurantId, dietaryId);
      }

      for (const review of rest.reviews) {
        const userId = userIds.get(review.reviewerKey);
        if (!userId) {
          throw new Error(`Unknown reviewer key in seed data: ${review.reviewerKey}`);
        }
        insertReview.run(restaurantId, userId, review.rating, review.comment, review.createdAt);
      }

      updateRestaurantAggregates.run(restaurantId, restaurantId, restaurantId);
    }
  });

  runSeedTx();

  const count = (table: string): number =>
    (db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count;

  return {
    restaurants: count('restaurants'),
    cuisines: count('cuisines'),
    dietaryOptions: count('dietary_options'),
    users: count('users'),
    reviews: count('reviews'),
  };
}

if (require.main === module) {
  const demoUserPassword = requireDemoUserPassword(env);
  try {
    const db = getDb(env.databaseUrl);
    runMigrations(db);
    const summary = seedDatabase(db, {
      demoUserEmail: env.demoUserEmail,
      demoUserPassword,
    });
    logger.info('Database seed completed', { ...summary });
  } finally {
    closeDb();
  }
}
