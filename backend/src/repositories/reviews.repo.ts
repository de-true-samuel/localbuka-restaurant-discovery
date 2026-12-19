import type { SqliteDatabase } from '../db/connection';
import type { CreateReviewResponse, RestaurantRatingSummary, ReviewDto } from '../types/api';
import type { ReviewCursorPayload } from '../utils/cursor';
import { AppError } from '../utils/errors';

interface ReviewJoinedRow {
  id: number;
  restaurant_id: number;
  rating: number;
  comment: string;
  author_id: number;
  author_display_name: string;
  created_at: string;
}

export function mapReviewRow(row: ReviewJoinedRow): ReviewDto {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    rating: row.rating,
    comment: row.comment,
    author: {
      id: row.author_id,
      displayName: row.author_display_name,
    },
    createdAt: row.created_at,
  };
}

export class ReviewsRepository {
  constructor(private readonly db: SqliteDatabase) {}

  findByRestaurantId(
    restaurantId: number,
    cursor: ReviewCursorPayload | null,
    limitPlusOne: number,
  ): ReviewDto[] {
    const whereParts = ['rv.restaurant_id = ?'];
    const params: Array<string | number> = [restaurantId];

    if (cursor) {
      whereParts.push('(rv.created_at < ? OR (rv.created_at = ? AND rv.id < ?))');
      params.push(cursor.createdAt, cursor.createdAt, cursor.id);
    }

    const rows = this.db
      .prepare(
        `SELECT
           rv.id,
           rv.restaurant_id,
           rv.rating,
           rv.comment,
           u.id AS author_id,
           u.display_name AS author_display_name,
           rv.created_at
         FROM reviews rv
         INNER JOIN users u ON u.id = rv.user_id
         WHERE ${whereParts.join(' AND ')}
         ORDER BY rv.created_at DESC, rv.id DESC
         LIMIT ?`,
      )
      .all(...params, limitPlusOne) as ReviewJoinedRow[];

    return rows.map(mapReviewRow);
  }

  createWithAggregateUpdate(params: {
    restaurantId: number;
    userId: number;
    rating: number;
    comment: string;
  }): CreateReviewResponse {
    const insertReview = this.db.prepare(
      'INSERT INTO reviews (restaurant_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
    );
    const updateAggregates = this.db.prepare(
      `UPDATE restaurants
       SET
         review_count = (SELECT COUNT(*) FROM reviews WHERE restaurant_id = ?),
         rating = ROUND(COALESCE((SELECT AVG(rating) FROM reviews WHERE restaurant_id = ?), 0.0), 1)
       WHERE id = ?`,
    );
    const selectReview = this.db.prepare(
      `SELECT
         rv.id,
         rv.restaurant_id,
         rv.rating,
         rv.comment,
         u.id AS author_id,
         u.display_name AS author_display_name,
         rv.created_at
       FROM reviews rv
       INNER JOIN users u ON u.id = rv.user_id
       WHERE rv.id = ?`,
    );
    const selectSummary = this.db.prepare(
      'SELECT id, rating, review_count AS reviewCount FROM restaurants WHERE id = ?',
    );

    const runTx = this.db.transaction(() => {
      const info = insertReview.run(
        params.restaurantId,
        params.userId,
        params.rating,
        params.comment,
      );
      updateAggregates.run(params.restaurantId, params.restaurantId, params.restaurantId);

      const reviewRow = selectReview.get(Number(info.lastInsertRowid)) as
        | ReviewJoinedRow
        | undefined;
      const summary = selectSummary.get(params.restaurantId) as
        | RestaurantRatingSummary
        | undefined;

      if (!reviewRow || !summary) {
        throw AppError.internal('Failed to load created review');
      }

      return {
        review: mapReviewRow(reviewRow),
        restaurantSummary: summary,
      };
    });

    return runTx();
  }
}
