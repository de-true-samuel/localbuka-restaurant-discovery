import { apiRequest } from './apiClient';
import type { FilterOptionsResponse, PageInfo, RestaurantSummary } from '../types/api';
import {
  buildRestaurantsQueryString,
  EMPTY_FILTERS,
  type RestaurantsQueryParams,
} from '../utils/queryParams';

export interface RestaurantsListResponse {
  data: RestaurantSummary[];
  pageInfo: PageInfo;
}

export interface RequestControlOptions {
  signal?: AbortSignal;
}

export async function fetchRestaurants(
  params: Partial<RestaurantsQueryParams> = {},
  options: RequestControlOptions = {},
): Promise<RestaurantsListResponse> {
  const qs = buildRestaurantsQueryString({
    q: params.q,
    filters: params.filters ?? EMPTY_FILTERS,
    sort: params.sort ?? 'rating',
    limit: params.limit ?? 12,
    cursor: params.cursor,
  });

  return apiRequest<RestaurantsListResponse>(`/restaurants${qs}`, {
    signal: options.signal,
  });
}

export async function fetchFilterOptions(
  options: RequestControlOptions = {},
): Promise<FilterOptionsResponse> {
  return apiRequest<FilterOptionsResponse>('/filters', {
    signal: options.signal,
  });
}
