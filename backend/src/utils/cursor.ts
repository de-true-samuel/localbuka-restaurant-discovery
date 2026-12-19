import crypto from 'node:crypto';
import { AppError } from './errors';
import type {
  RestaurantListQuery,
  RestaurantSort,
  SortOrder,
} from '../validators/restaurants.schema';

export interface RestaurantCursorPayload {
  v: 1;
  sort: RestaurantSort;
  order: SortOrder;
  value: number | null;
  id: number;
  filterHash: string;
}

export function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

function roundCoord(value?: number): number | null {
  return value === undefined ? null : Number(value.toFixed(4));
}

export function computeFilterHash(
  query: Pick<
    RestaurantListQuery,
    'q' | 'cuisines' | 'priceTiers' | 'minRating' | 'dietary' | 'openNow' | 'lat' | 'lng'
  >,
): string {
  const canonical = JSON.stringify({
    q: query.q ? query.q.toLowerCase() : null,
    cuisines: query.cuisines,
    priceTiers: query.priceTiers,
    minRating: query.minRating ?? null,
    dietary: query.dietary,
    openNow: query.openNow ?? null,
    lat: roundCoord(query.lat),
    lng: roundCoord(query.lng),
  });

  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 8);
}

export function encodeRestaurantCursor(payload: RestaurantCursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
}

export function decodeRestaurantCursor(
  rawCursor: string,
  expected: { sort: RestaurantSort; order: SortOrder; filterHash: string },
): RestaurantCursorPayload {
  if (!/^[A-Za-z0-9_-]+$/.test(rawCursor)) {
    throw AppError.invalidCursor();
  }

  let parsed: unknown;
  try {
    const json = Buffer.from(rawCursor, 'base64url').toString('utf-8');
    parsed = JSON.parse(json);
  } catch {
    throw AppError.invalidCursor();
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw AppError.invalidCursor();
  }

  const record = parsed as Record<string, unknown>;
  const isValidValue =
    (typeof record.value === 'number' && Number.isFinite(record.value)) ||
    (expected.sort === 'distance' && record.value === null);
  const isValid =
    record.v === 1 &&
    record.sort === expected.sort &&
    record.order === expected.order &&
    record.filterHash === expected.filterHash &&
    isValidValue &&
    typeof record.id === 'number' &&
    Number.isSafeInteger(record.id) &&
    record.id > 0;

  if (!isValid) {
    throw AppError.invalidCursor();
  }

  return {
    v: 1,
    sort: record.sort as RestaurantSort,
    order: record.order as SortOrder,
    value: record.value as number | null,
    id: record.id as number,
    filterHash: record.filterHash as string,
  };
}

export interface ReviewCursorPayload {
  v: 1;
  createdAt: string;
  id: number;
}

export function encodeReviewCursor(payload: ReviewCursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
}

export function decodeReviewCursor(rawCursor: string): ReviewCursorPayload {
  if (!/^[A-Za-z0-9_-]+$/.test(rawCursor)) {
    throw AppError.invalidCursor();
  }

  let parsed: unknown;
  try {
    const json = Buffer.from(rawCursor, 'base64url').toString('utf-8');
    parsed = JSON.parse(json);
  } catch {
    throw AppError.invalidCursor();
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw AppError.invalidCursor();
  }

  const record = parsed as Record<string, unknown>;
  const isValid =
    record.v === 1 &&
    typeof record.createdAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(record.createdAt) &&
    typeof record.id === 'number' &&
    Number.isSafeInteger(record.id) &&
    record.id > 0;

  if (!isValid) {
    throw AppError.invalidCursor();
  }

  return {
    v: 1,
    createdAt: record.createdAt as string,
    id: record.id as number,
  };
}
