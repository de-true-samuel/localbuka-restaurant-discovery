import type { SqliteDatabase } from '../db/connection';
import type { FilterOption, RestaurantDetail, RestaurantSummary } from '../types/api';
import { escapeLikePattern, type RestaurantCursorPayload } from '../utils/cursor';
import { haversineDistanceKm } from '../utils/geo';
import type { RestaurantListQuery, RestaurantSort } from '../validators/restaurants.schema';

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
  latitude: number | null;
  longitude: number | null;
}

interface RestaurantDetailRow extends RestaurantRow {
  created_at: string;
}

interface RestaurantTagRow {
  restaurant_id: number;
  name: string;
}

// Strict allowlist mapping SQL sort keys to column expressions (never interpolate user input)
const SORT_COLUMN_MAP: Record<Exclude<RestaurantSort, 'distance'>, string> = {
  rating: 'r.rating',
  deliveryTime: 'r.delivery_time_minutes',
  price: 'r.price_tier',
};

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
  distanceKm?: number | null,
): RestaurantSummary {
  const base: RestaurantSummary = {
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
  if (distanceKm !== undefined) {
    base.distanceKm = distanceKm;
  }
  return base;
}

function computeDistance(
  row: { latitude: number | null; longitude: number | null },
  query: Pick<RestaurantListQuery, 'lat' | 'lng'>,
): number | null | undefined {
  if (query.lat === undefined || query.lng === undefined) {
    return undefined;
  }
  if (row.latitude === null || row.longitude === null) {
    return null;
  }
  return haversineDistanceKm(query.lat, query.lng, row.latitude, row.longitude);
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

  findRestaurants(
    query: RestaurantListQuery,
    cursor: RestaurantCursorPayload | null,
    limitPlusOne: number,
  ): RestaurantSummary[] {
    const whereClauses: string[] = [];
    const params: Array<string | number> = [];

    if (query.q) {
      const pattern = `%${escapeLikePattern(query.q.toLowerCase())}%`;
      whereClauses.push(
        `(LOWER(r.name) LIKE ? ESCAPE '\\'
          OR LOWER(r.short_description) LIKE ? ESCAPE '\\'
          OR EXISTS (
            SELECT 1 FROM restaurant_cuisines rc
            INNER JOIN cuisines c ON c.id = rc.cuisine_id
            WHERE rc.restaurant_id = r.id
              AND LOWER(c.name) LIKE ? ESCAPE '\\'
          ))`,
      );
      params.push(pattern, pattern, pattern);
    }

    if (query.cuisines.length > 0) {
      const placeholders = query.cuisines.map(() => '?').join(', ');
      whereClauses.push(
        `EXISTS (
          SELECT 1 FROM restaurant_cuisines rc
          INNER JOIN cuisines c ON c.id = rc.cuisine_id
          WHERE rc.restaurant_id = r.id
            AND (LOWER(c.slug) IN (${placeholders}) OR LOWER(c.name) IN (${placeholders}))
        )`,
      );
      params.push(...query.cuisines, ...query.cuisines);
    }

    if (query.priceTiers.length > 0) {
      const placeholders = query.priceTiers.map(() => '?').join(', ');
      whereClauses.push(`r.price_tier IN (${placeholders})`);
      params.push(...query.priceTiers);
    }

    if (query.minRating !== undefined) {
      whereClauses.push('r.rating >= ?');
      params.push(query.minRating);
    }

    if (query.dietary.length > 0) {
      const placeholders = query.dietary.map(() => '?').join(', ');
      whereClauses.push(
        `EXISTS (
          SELECT 1 FROM restaurant_dietary_options rdo
          INNER JOIN dietary_options d ON d.id = rdo.dietary_option_id
          WHERE rdo.restaurant_id = r.id
            AND (LOWER(d.slug) IN (${placeholders}) OR LOWER(d.name) IN (${placeholders}))
        )`,
      );
      params.push(...query.dietary, ...query.dietary);
    }

    if (query.openNow !== undefined) {
      whereClauses.push('r.is_open_now = ?');
      params.push(query.openNow ? 1 : 0);
    }

    let rows: RestaurantRow[];
    let distancesById: Map<number, number | null> | null = null;

    if (query.sort === 'distance') {
      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
      const candidates = this.db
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
             r.city,
             r.latitude,
             r.longitude
           FROM restaurants r
           ${whereSql}`,
        )
        .all(...params) as RestaurantRow[];

      const withDistance = candidates.map((row) => ({
        row,
        distance: computeDistance(row, query) ?? null,
      }));

      // Null coordinates always sort last on both asc and desc; tie-break by id ASC.
      withDistance.sort((a, b) => {
        if (a.distance === null && b.distance === null) {
          return a.row.id - b.row.id;
        }
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        if (a.distance !== b.distance) {
          return query.order === 'asc' ? a.distance - b.distance : b.distance - a.distance;
        }
        return a.row.id - b.row.id;
      });

      const filtered = cursor
        ? withDistance.filter(({ row, distance }) => {
            if (cursor.value === null) {
              return distance === null && row.id > cursor.id;
            }
            if (distance === null) {
              return true;
            }
            if (distance === cursor.value) {
              return row.id > cursor.id;
            }
            return query.order === 'asc' ? distance > cursor.value : distance < cursor.value;
          })
        : withDistance;

      const sliced = filtered.slice(0, limitPlusOne);
      distancesById = new Map(sliced.map((entry) => [entry.row.id, entry.distance]));
      rows = sliced.map((entry) => entry.row);
    } else {
      const sortColumn = SORT_COLUMN_MAP[query.sort];
      const sortDirection = query.order === 'asc' ? 'ASC' : 'DESC';

      if (cursor) {
        const comparison = query.order === 'asc' ? '>' : '<';
        whereClauses.push(`(${sortColumn} ${comparison} ? OR (${sortColumn} = ? AND r.id > ?))`);
        params.push(cursor.value as number, cursor.value as number, cursor.id);
      }

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      rows = this.db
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
             r.city,
             r.latitude,
             r.longitude
           FROM restaurants r
           ${whereSql}
           ORDER BY ${sortColumn} ${sortDirection}, r.id ASC
           LIMIT ?`,
        )
        .all(...params, limitPlusOne) as RestaurantRow[];
    }

    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const idPlaceholders = ids.map(() => '?').join(', ');

    const cuisineRows = this.db
      .prepare(
        `SELECT rc.restaurant_id, c.name
         FROM restaurant_cuisines rc
         INNER JOIN cuisines c ON c.id = rc.cuisine_id
         WHERE rc.restaurant_id IN (${idPlaceholders})
         ORDER BY c.name ASC`,
      )
      .all(...ids) as RestaurantTagRow[];

    const dietaryRows = this.db
      .prepare(
        `SELECT rdo.restaurant_id, d.name
         FROM restaurant_dietary_options rdo
         INNER JOIN dietary_options d ON d.id = rdo.dietary_option_id
         WHERE rdo.restaurant_id IN (${idPlaceholders})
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
        distancesById ? (distancesById.get(row.id) ?? null) : computeDistance(row, query),
      ),
    );
  }

  existsById(id: number): boolean {
    const row = this.db.prepare('SELECT 1 FROM restaurants WHERE id = ?').get(id);
    return row !== undefined;
  }

  findById(id: number): RestaurantDetail | null {
    const row = this.db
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
           r.city,
           r.latitude,
           r.longitude,
           r.created_at
         FROM restaurants r
         WHERE r.id = ?`,
      )
      .get(id) as RestaurantDetailRow | undefined;

    if (!row) {
      return null;
    }

    const cuisineRows = this.db
      .prepare(
        `SELECT rc.restaurant_id, c.name
         FROM restaurant_cuisines rc
         INNER JOIN cuisines c ON c.id = rc.cuisine_id
         WHERE rc.restaurant_id = ?
         ORDER BY c.name ASC`,
      )
      .all(id) as RestaurantTagRow[];

    const dietaryRows = this.db
      .prepare(
        `SELECT rdo.restaurant_id, d.name
         FROM restaurant_dietary_options rdo
         INNER JOIN dietary_options d ON d.id = rdo.dietary_option_id
         WHERE rdo.restaurant_id = ?
         ORDER BY d.name ASC`,
      )
      .all(id) as RestaurantTagRow[];

    return {
      ...mapRestaurantSummaryRow(
        row,
        cuisineRows.map((c) => c.name),
        dietaryRows.map((d) => d.name),
      ),
      latitude: row.latitude,
      longitude: row.longitude,
      createdAt: row.created_at,
    };
  }
}
