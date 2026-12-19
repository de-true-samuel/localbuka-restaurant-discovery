export type RestaurantSort = 'rating' | 'deliveryTime' | 'price' | 'distance';
export type SortOrder = 'asc' | 'desc';

export interface SortOption {
  value: RestaurantSort;
  label: string;
  order: SortOrder;
}

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'rating', label: 'Top Rated', order: 'desc' },
  { value: 'deliveryTime', label: 'Fastest', order: 'asc' },
  { value: 'price', label: 'Lowest Price', order: 'asc' },
  { value: 'distance', label: 'Nearest', order: 'asc' },
] as const;

export const DEFAULT_SORT_ORDER: Record<RestaurantSort, SortOrder> = {
  rating: 'desc',
  deliveryTime: 'asc',
  price: 'asc',
  distance: 'asc',
};

export interface RestaurantFilters {
  cuisines: string[];
  priceTiers: Array<1 | 2 | 3 | 4>;
  minRating: number | null;
  dietary: string[];
  openNow: boolean;
}

export const EMPTY_FILTERS: RestaurantFilters = {
  cuisines: [],
  priceTiers: [],
  minRating: null,
  dietary: [],
  openNow: false,
};

export function countActiveFilters(filters: RestaurantFilters): number {
  return (
    filters.cuisines.length +
    filters.priceTiers.length +
    filters.dietary.length +
    (filters.minRating !== null ? 1 : 0) +
    (filters.openNow ? 1 : 0)
  );
}

export function cloneFilters(filters: RestaurantFilters): RestaurantFilters {
  return {
    cuisines: [...filters.cuisines],
    priceTiers: [...filters.priceTiers],
    minRating: filters.minRating,
    dietary: [...filters.dietary],
    openNow: filters.openNow,
  };
}

export interface RestaurantsQueryParams {
  q?: string;
  filters: RestaurantFilters;
  sort: RestaurantSort;
  lat?: number | null;
  lng?: number | null;
  limit?: number;
  cursor?: string | null;
}

export function buildRestaurantsQueryString(params: RestaurantsQueryParams): string {
  const search = new URLSearchParams();
  const trimmedQ = params.q?.trim();
  if (trimmedQ) {
    search.set('q', trimmedQ);
  }

  const sortedCuisines = Array.from(
    new Set(params.filters.cuisines.map((c) => c.trim().toLowerCase()).filter(Boolean)),
  ).sort();
  if (sortedCuisines.length > 0) {
    search.set('cuisine', sortedCuisines.join(','));
  }

  const sortedTiers = Array.from(new Set(params.filters.priceTiers)).sort((a, b) => a - b);
  if (sortedTiers.length > 0) {
    search.set('priceTier', sortedTiers.join(','));
  }

  if (params.filters.minRating !== null) {
    search.set('minRating', String(params.filters.minRating));
  }

  const sortedDietary = Array.from(
    new Set(params.filters.dietary.map((d) => d.trim().toLowerCase()).filter(Boolean)),
  ).sort();
  if (sortedDietary.length > 0) {
    search.set('dietary', sortedDietary.join(','));
  }

  if (params.filters.openNow) {
    search.set('openNow', 'true');
  }

  search.set('sort', params.sort);
  search.set('order', DEFAULT_SORT_ORDER[params.sort]);
  if (
    typeof params.lat === 'number' &&
    Number.isFinite(params.lat) &&
    typeof params.lng === 'number' &&
    Number.isFinite(params.lng)
  ) {
    search.set('lat', params.lat.toFixed(4));
    search.set('lng', params.lng.toFixed(4));
  }
  search.set('limit', String(params.limit ?? 12));

  if (params.cursor) {
    search.set('cursor', params.cursor);
  }

  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}
