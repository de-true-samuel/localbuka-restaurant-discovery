import { z } from 'zod';
import { AppError, type FieldErrors } from '../utils/errors';

export type RestaurantSort = 'rating' | 'deliveryTime' | 'price' | 'distance';
export type SortOrder = 'asc' | 'desc';

export interface RestaurantListQuery {
  q?: string;
  cuisines: string[];
  priceTiers: Array<1 | 2 | 3 | 4>;
  minRating?: number;
  dietary: string[];
  openNow?: boolean;
  sort: RestaurantSort;
  order: SortOrder;
  lat?: number;
  lng?: number;
  limit: number;
  cursor?: string;
}

const DEFAULT_ORDER_BY_SORT: Record<RestaurantSort, SortOrder> = {
  rating: 'desc',
  deliveryTime: 'asc',
  price: 'asc',
  distance: 'asc',
};

const STRICT_NUMBER_REGEX = /^\d+(?:\.\d+)?$/;
const STRICT_SIGNED_NUMBER_REGEX = /^-?\d+(?:\.\d+)?$/;
const STRICT_INT_REGEX = /^\d+$/;

function toStringArray(raw: unknown): string[] | null {
  if (raw === undefined) {
    return [];
  }
  const items = Array.isArray(raw) ? raw : [raw];
  const tokens: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') {
      return null;
    }
    for (const part of item.split(',')) {
      const trimmed = part.trim();
      if (trimmed.length > 0) {
        tokens.push(trimmed);
      }
    }
  }
  return tokens;
}

function addFieldError(errors: FieldErrors, field: string, message: string): void {
  if (!errors[field]) {
    errors[field] = [];
  }
  errors[field].push(message);
}

const sortSchema = z.enum(['rating', 'deliveryTime', 'price', 'distance']);
const orderSchema = z.enum(['asc', 'desc']);
const openNowSchema = z.enum(['true', 'false']);

export function parseRestaurantListQuery(rawQuery: Record<string, unknown>): RestaurantListQuery {
  const fieldErrors: FieldErrors = {};

  // q: optional trimmed string, max 100 chars (whitespace-only treated as omitted)
  let q: string | undefined;
  if (rawQuery.q !== undefined) {
    if (typeof rawQuery.q !== 'string') {
      addFieldError(fieldErrors, 'q', 'Must be a string');
    } else {
      const trimmed = rawQuery.q.trim();
      if (trimmed.length > 100) {
        addFieldError(fieldErrors, 'q', 'Search query must be 100 characters or fewer');
      } else if (trimmed.length > 0) {
        q = trimmed;
      }
    }
  }

  // cuisine: comma-separated or repeated, canonicalized (lowercased, deduplicated, sorted)
  let cuisines: string[] = [];
  const rawCuisines = toStringArray(rawQuery.cuisine);
  if (rawCuisines === null) {
    addFieldError(fieldErrors, 'cuisine', 'Must be a string or list of strings');
  } else {
    cuisines = Array.from(new Set(rawCuisines.map((c) => c.toLowerCase()))).sort();
  }

  // priceTier: comma-separated or repeated integers 1..4, canonicalized
  let priceTiers: Array<1 | 2 | 3 | 4> = [];
  const rawPriceTiers = toStringArray(rawQuery.priceTier);
  if (rawPriceTiers === null) {
    addFieldError(fieldErrors, 'priceTier', 'Must contain integers between 1 and 4');
  } else {
    const parsed = new Set<1 | 2 | 3 | 4>();
    let invalidTier = false;
    for (const token of rawPriceTiers) {
      if (!STRICT_INT_REGEX.test(token)) {
        invalidTier = true;
        break;
      }
      const num = Number(token);
      if (num < 1 || num > 4) {
        invalidTier = true;
        break;
      }
      parsed.add(num as 1 | 2 | 3 | 4);
    }
    if (invalidTier) {
      addFieldError(fieldErrors, 'priceTier', 'Each priceTier must be an integer between 1 and 4');
    } else {
      priceTiers = Array.from(parsed).sort((a, b) => a - b);
    }
  }

  // minRating: strict numeric string 0..5 (never coerces "" to 0)
  let minRating: number | undefined;
  if (rawQuery.minRating !== undefined) {
    if (typeof rawQuery.minRating !== 'string' || !STRICT_NUMBER_REGEX.test(rawQuery.minRating.trim())) {
      addFieldError(fieldErrors, 'minRating', 'Must be a number between 0 and 5');
    } else {
      const num = Number(rawQuery.minRating.trim());
      if (!Number.isFinite(num) || num < 0 || num > 5) {
        addFieldError(fieldErrors, 'minRating', 'Must be between 0 and 5');
      } else {
        minRating = num;
      }
    }
  }

  // dietary: comma-separated or repeated, canonicalized (lowercased, deduplicated, sorted)
  let dietary: string[] = [];
  const rawDietary = toStringArray(rawQuery.dietary);
  if (rawDietary === null) {
    addFieldError(fieldErrors, 'dietary', 'Must be a string or list of strings');
  } else {
    dietary = Array.from(new Set(rawDietary.map((d) => d.toLowerCase()))).sort();
  }

  // openNow: strict "true" or "false" only
  let openNow: boolean | undefined;
  if (rawQuery.openNow !== undefined) {
    const parsedOpen = openNowSchema.safeParse(rawQuery.openNow);
    if (!parsedOpen.success) {
      addFieldError(fieldErrors, 'openNow', 'Must be strictly "true" or "false"');
    } else {
      openNow = parsedOpen.data === 'true';
    }
  }

  // sort
  let sort: RestaurantSort = 'rating';
  if (rawQuery.sort !== undefined) {
    const parsedSort = sortSchema.safeParse(rawQuery.sort);
    if (!parsedSort.success) {
      addFieldError(fieldErrors, 'sort', 'Must be one of: rating, deliveryTime, price, distance');
    } else {
      sort = parsedSort.data;
    }
  }

  // order
  let order: SortOrder = DEFAULT_ORDER_BY_SORT[sort];
  if (rawQuery.order !== undefined) {
    const parsedOrder = orderSchema.safeParse(rawQuery.order);
    if (!parsedOrder.success) {
      addFieldError(fieldErrors, 'order', 'Must be either "asc" or "desc"');
    } else {
      order = parsedOrder.data;
    }
  }

  // lat / lng: optional unless sort=distance; must be provided together and within bounds
  let lat: number | undefined;
  let lng: number | undefined;
  const hasLat = rawQuery.lat !== undefined;
  const hasLng = rawQuery.lng !== undefined;

  if (hasLat) {
    if (
      typeof rawQuery.lat !== 'string' ||
      !STRICT_SIGNED_NUMBER_REGEX.test(rawQuery.lat.trim())
    ) {
      addFieldError(fieldErrors, 'lat', 'Must be a number between -90 and 90');
    } else {
      const num = Number(rawQuery.lat.trim());
      if (!Number.isFinite(num) || num < -90 || num > 90) {
        addFieldError(fieldErrors, 'lat', 'Must be between -90 and 90');
      } else {
        lat = num;
      }
    }
  }

  if (hasLng) {
    if (
      typeof rawQuery.lng !== 'string' ||
      !STRICT_SIGNED_NUMBER_REGEX.test(rawQuery.lng.trim())
    ) {
      addFieldError(fieldErrors, 'lng', 'Must be a number between -180 and 180');
    } else {
      const num = Number(rawQuery.lng.trim());
      if (!Number.isFinite(num) || num < -180 || num > 180) {
        addFieldError(fieldErrors, 'lng', 'Must be between -180 and 180');
      } else {
        lng = num;
      }
    }
  }

  if (sort === 'distance') {
    if (!hasLat) {
      addFieldError(fieldErrors, 'lat', 'lat is required when sort=distance');
    }
    if (!hasLng) {
      addFieldError(fieldErrors, 'lng', 'lng is required when sort=distance');
    }
  } else if (hasLat !== hasLng) {
    if (!hasLat) {
      addFieldError(fieldErrors, 'lat', 'lat and lng must be provided together');
    }
    if (!hasLng) {
      addFieldError(fieldErrors, 'lng', 'lat and lng must be provided together');
    }
  }

  // limit: strict integer 1..50, default 12
  let limit = 12;
  if (rawQuery.limit !== undefined) {
    if (typeof rawQuery.limit !== 'string' || !STRICT_INT_REGEX.test(rawQuery.limit.trim())) {
      addFieldError(fieldErrors, 'limit', 'Must be an integer between 1 and 50');
    } else {
      const num = Number(rawQuery.limit.trim());
      if (num < 1 || num > 50) {
        addFieldError(fieldErrors, 'limit', 'Must be an integer between 1 and 50');
      } else {
        limit = num;
      }
    }
  }

  // cursor: optional opaque non-empty string (decoded & validated in service)
  let cursor: string | undefined;
  if (rawQuery.cursor !== undefined) {
    if (typeof rawQuery.cursor !== 'string' || rawQuery.cursor.trim().length === 0) {
      addFieldError(fieldErrors, 'cursor', 'Cursor must be a non-empty string');
    } else {
      cursor = rawQuery.cursor.trim();
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw AppError.validation('Invalid query parameters', fieldErrors);
  }

  return {
    q,
    cuisines,
    priceTiers,
    minRating,
    dietary,
    openNow,
    sort,
    order,
    lat,
    lng,
    limit,
    cursor,
  };
}

export function parsePositiveIntId(rawId: unknown, fieldName = 'id'): number {
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId.trim())) {
    throw AppError.validation(`Invalid ${fieldName}`, {
      [fieldName]: [`${fieldName} must be a positive integer`],
    });
  }
  const num = Number(rawId.trim());
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw AppError.validation(`Invalid ${fieldName}`, {
      [fieldName]: [`${fieldName} must be a positive integer`],
    });
  }
  return num;
}

export interface ReviewsListQuery {
  limit: number;
  cursor?: string;
}

export function parseReviewsListQuery(rawQuery: Record<string, unknown>): ReviewsListQuery {
  const fieldErrors: FieldErrors = {};

  let limit = 20;
  if (rawQuery.limit !== undefined) {
    if (typeof rawQuery.limit !== 'string' || !STRICT_INT_REGEX.test(rawQuery.limit.trim())) {
      addFieldError(fieldErrors, 'limit', 'Must be an integer between 1 and 50');
    } else {
      const num = Number(rawQuery.limit.trim());
      if (num < 1 || num > 50) {
        addFieldError(fieldErrors, 'limit', 'Must be an integer between 1 and 50');
      } else {
        limit = num;
      }
    }
  }

  let cursor: string | undefined;
  if (rawQuery.cursor !== undefined) {
    if (typeof rawQuery.cursor !== 'string' || rawQuery.cursor.trim().length === 0) {
      addFieldError(fieldErrors, 'cursor', 'Cursor must be a non-empty string');
    } else {
      cursor = rawQuery.cursor.trim();
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw AppError.validation('Invalid query parameters', fieldErrors);
  }

  return { limit, cursor };
}
