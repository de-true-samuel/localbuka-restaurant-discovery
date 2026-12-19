import { apiRequest } from './apiClient';
import type {
  FilterOptionsResponse,
  PageInfo,
  RestaurantDetail,
  RestaurantSummary,
  Review,
} from '../types/api';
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

export async function fetchRestaurantDetail(
  restaurantId: number,
  options: RequestControlOptions = {},
): Promise<RestaurantDetail> {
  return apiRequest<RestaurantDetail>(`/restaurants/${restaurantId}`, {
    signal: options.signal,
  });
}

export interface ReviewsListResponse {
  data: Review[];
  pageInfo: PageInfo;
}

export async function fetchRestaurantReviews(
  restaurantId: number,
  options: RequestControlOptions & { limit?: number; cursor?: string | null } = {},
): Promise<ReviewsListResponse> {
  const limit = options.limit ?? 20;
  const cursorPart = options.cursor ? `&cursor=${encodeURIComponent(options.cursor)}` : '';
  return apiRequest<ReviewsListResponse>(
    `/restaurants/${restaurantId}/reviews?limit=${limit}${cursorPart}`,
    { signal: options.signal },
  );
}

export interface CreateReviewResponse {
  review: Review;
  restaurantSummary: {
    id: number;
    rating: number;
    reviewCount: number;
  };
}

export async function createRestaurantReview(
  restaurantId: number,
  payload: { rating: number; comment: string },
): Promise<CreateReviewResponse> {
  return apiRequest<CreateReviewResponse>(`/restaurants/${restaurantId}/reviews`, {
    method: 'POST',
    body: payload,
  });
}
