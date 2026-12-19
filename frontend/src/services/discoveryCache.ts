import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RestaurantSummary } from '../types/api';

export const DISCOVERY_CACHE_KEY = 'localbuka:discovery_cache:v1';

export interface DiscoveryCacheSnapshot {
  items: RestaurantSummary[];
  savedAt: string;
}

function isValidRestaurantSummary(value: unknown): value is RestaurantSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    typeof candidate.shortDescription === 'string' &&
    typeof candidate.imageUrl === 'string' &&
    Array.isArray(candidate.cuisines) &&
    typeof candidate.priceTier === 'number' &&
    typeof candidate.rating === 'number' &&
    typeof candidate.reviewCount === 'number' &&
    typeof candidate.deliveryTimeMinutes === 'number' &&
    Array.isArray(candidate.dietaryOptions) &&
    typeof candidate.isOpenNow === 'boolean' &&
    typeof candidate.neighborhood === 'string' &&
    typeof candidate.city === 'string'
  );
}

function isValidSnapshot(value: unknown): value is DiscoveryCacheSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.savedAt !== 'string' || Number.isNaN(new Date(candidate.savedAt).getTime())) {
    return false;
  }
  if (!Array.isArray(candidate.items)) {
    return false;
  }
  return candidate.items.every(isValidRestaurantSummary);
}

export async function saveDiscoveryCache(
  items: RestaurantSummary[],
  savedAt = new Date().toISOString(),
): Promise<void> {
  try {
    const payload: DiscoveryCacheSnapshot = { items, savedAt };
    await AsyncStorage.setItem(DISCOVERY_CACHE_KEY, JSON.stringify(payload));
  } catch (err) {
    if (__DEV__) {
      console.warn('[LocalBuka] Failed to persist discovery cache:', err);
    }
  }
}

export async function readDiscoveryCache(): Promise<DiscoveryCacheSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(DISCOVERY_CACHE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSnapshot(parsed)) {
      return null;
    }
    return parsed;
  } catch (err) {
    if (__DEV__) {
      console.warn('[LocalBuka] Ignoring unreadable discovery cache:', err);
    }
    return null;
  }
}

export async function clearDiscoveryCache(): Promise<void> {
  try {
    await AsyncStorage.removeItem(DISCOVERY_CACHE_KEY);
  } catch (err) {
    if (__DEV__) {
      console.warn('[LocalBuka] Failed to clear discovery cache:', err);
    }
  }
}
