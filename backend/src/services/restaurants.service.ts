import type { RestaurantsRepository } from '../repositories/restaurants.repo';
import type { PaginatedResponse, RestaurantSummary } from '../types/api';

const DEFAULT_LIMIT = 12;

export class RestaurantsService {
  constructor(private readonly restaurantsRepo: RestaurantsRepository) {}

  listBasic(limit = DEFAULT_LIMIT): PaginatedResponse<RestaurantSummary> {
    const rows = this.restaurantsRepo.listBasic(limit + 1);
    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;

    return {
      data,
      pageInfo: {
        nextCursor: null, // Full keyset cursor encoding added in T-09
        hasMore,
        limit,
      },
    };
  }
}
