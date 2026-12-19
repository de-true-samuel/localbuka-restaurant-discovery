import { apiRequest } from './apiClient';
import type { PageInfo, RestaurantSummary } from '../types/api';

export interface RestaurantsListResponse {
  data: RestaurantSummary[];
  pageInfo: PageInfo;
}

export interface FetchRestaurantsOptions {
  signal?: AbortSignal;
}

export async function fetchRestaurants(
  options: FetchRestaurantsOptions = {},
): Promise<RestaurantsListResponse> {
  return apiRequest<RestaurantsListResponse>('/restaurants', {
    signal: options.signal,
  });
}
