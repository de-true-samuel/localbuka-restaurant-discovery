import type { SqliteDatabase } from '../db/connection';
import type { FilterOption, RestaurantSummary } from '../types/api';

interface RestaurantRow {
  id: number;
  name: string;
  short_description: string;
  image_url: string;
  price_tier: 1 | 2 | 3 | 4;
  rating: number;
  review_count: number;
  delivery_time_minutes: number;
  is_open_now: number;
  neighborhood: string;
  city: string;
}

interface RestaurantTagRow {
  restaurant_id: number;
  name: string;
}

function mapTagsByRestaurantId(rows: RestaurantTagRow[]): Map<number, string[]> {
  const map = new Map<number, string[]>();
  for (const row of rows) {
    const list = map.get(row.restaurant_id);
    if (list) {
      list.push(row.name);
    } else {
      map.set(row.restaurant_id, [row.name]);
    }
  }
  return map;
}

export function mapRestaurantSummaryRow(
  row: RestaurantRow,
  cuisines: string[],
  dietaryOptions: string[],
): RestaurantSummary {
  return {
    id: row.id,
    name: row.name,
    shortDescription: row.short_description,
    imageUrl: row.image_url,
    cuisines,
    priceTier: row.price_tier,
    rating: row.rating,
    reviewCount: row.review_count,
    deliveryTimeMinutes: row.delivery_time_minutes,
    dietaryOptions,
    isOpenNow: row.is_open_now === 1,
    neighborhood: row.neighborhood,
    city: row.city,
  };
}

export class RestaurantsRepository {
  constructor(private readonly db: SqliteDatabase) {}

  getFilterOptions(): { cuisines: FilterOption[]; dietaryOptions: FilterOption[] } {
    const cuisines = this.db
      .prepare('SELECT slug, name FROM cuisines ORDER BY name ASC')
      .all() as FilterOption[];

    const dietaryOptions = this.db
      .prepare('SELECT slug, name FROM dietary_options ORDER BY name ASC')
      .all() as FilterOption[];

    return { cuisines, dietaryOptions };
  }

  listBasic(limitPlusOne: number): RestaurantSummary[] {
    const rows = this.db
      .prepare(
        `SELECT
           r.id,
           r.name,
           r.short_description,
           r.image_url,
           r.price_tier,
           r.rating,
           r.review_count,
           r.delivery_time_minutes,
           r.is_open_now,
           r.neighborhood,
           r.city
         FROM restaurants r
         ORDER BY r.rating DESC, r.id ASC
         LIMIT ?`,
      )
      .all(limitPlusOne) as RestaurantRow[];

    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const placeholders = ids.map(() => '?').join(', ');

    const cuisineRows = this.db
      .prepare(
        `SELECT rc.restaurant_id, c.name
         FROM restaurant_cuisines rc
         INNER JOIN cuisines c ON c.id = rc.cuisine_id
         WHERE rc.restaurant_id IN (${placeholders})
         ORDER BY c.name ASC`,
      )
      .all(...ids) as RestaurantTagRow[];

    const dietaryRows = this.db
      .prepare(
        `SELECT rdo.restaurant_id, d.name
         FROM restaurant_dietary_options rdo
         INNER JOIN dietary_options d ON d.id = rdo.dietary_option_id
         WHERE rdo.restaurant_id IN (${placeholders})
         ORDER BY d.name ASC`,
      )
      .all(...ids) as RestaurantTagRow[];

    const cuisinesById = mapTagsByRestaurantId(cuisineRows);
    const dietaryById = mapTagsByRestaurantId(dietaryRows);

    return rows.map((row) =>
      mapRestaurantSummaryRow(
        row,
        cuisinesById.get(row.id) ?? [],
        dietaryById.get(row.id) ?? [],
      ),
    );
  }
}
