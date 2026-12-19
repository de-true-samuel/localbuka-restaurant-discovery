import type { SqliteDatabase } from '../db/connection';
import type { ReviewDto } from '../types/api';
import type { ReviewCursorPayload } from '../utils/cursor';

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
}
