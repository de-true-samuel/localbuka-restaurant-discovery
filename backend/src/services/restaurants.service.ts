import type { RestaurantsRepository } from '../repositories/restaurants.repo';
import type {
  FilterOptionsResponse,
  PaginatedResponse,
  PriceTierOption,
  RestaurantDetail,
  RestaurantSummary,
} from '../types/api';
import {
  computeFilterHash,
  decodeRestaurantCursor,
  encodeRestaurantCursor,
} from '../utils/cursor';
import { AppError } from '../utils/errors';
import type { RestaurantListQuery, RestaurantSort } from '../validators/restaurants.schema';

const PRICE_TIERS: PriceTierOption[] = [
  { tier: 1, label: '₦500–₦1,500', shortLabel: '₦' },
  { tier: 2, label: '₦1,500–₦4,000', shortLabel: '₦₦' },
  { tier: 3, label: '₦4,000–₦8,000', shortLabel: '₦₦₦' },
  { tier: 4, label: '₦8,000+', shortLabel: '₦₦₦₦' },
];

function extractSortValue(item: RestaurantSummary, sort: RestaurantSort): number | null {
  switch (sort) {
    case 'rating':
      return item.rating;
    case 'deliveryTime':
      return item.deliveryTimeMinutes;
    case 'price':
      return item.priceTier;
    case 'distance':
      return item.distanceKm ?? null;
  }
}

export class RestaurantsService {
  constructor(private readonly restaurantsRepo: RestaurantsRepository) {}

  getFilters(): FilterOptionsResponse {
    const { cuisines, dietaryOptions } = this.restaurantsRepo.getFilterOptions();
    return {
      cuisines,
      dietaryOptions,
      priceTiers: PRICE_TIERS,
    };
  }

  list(query: RestaurantListQuery): PaginatedResponse<RestaurantSummary> {
    const filterHash = computeFilterHash(query);
    const decodedCursor = query.cursor
      ? decodeRestaurantCursor(query.cursor, {
          sort: query.sort,
          order: query.order,
          filterHash,
        })
      : null;

    const rows = this.restaurantsRepo.findRestaurants(query, decodedCursor, query.limit + 1);
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;

    let nextCursor: string | null = null;
    if (hasMore && data.length > 0) {
      const last = data[data.length - 1];
      nextCursor = encodeRestaurantCursor({
        v: 1,
        sort: query.sort,
        order: query.order,
        value: extractSortValue(last, query.sort),
        id: last.id,
        filterHash,
      });
    }

    return {
      data,
      pageInfo: {
        nextCursor,
        hasMore,
        limit: query.limit,
      },
    };
  }

  getById(id: number): RestaurantDetail {
    const restaurant = this.restaurantsRepo.findById(id);
    if (!restaurant) {
      throw AppError.restaurantNotFound();
    }
    return restaurant;
  }
}
