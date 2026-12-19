import type { RestaurantsRepository } from '../repositories/restaurants.repo';
import type {
  FilterOptionsResponse,
  PaginatedResponse,
  PriceTierOption,
  RestaurantSummary,
} from '../types/api';

const DEFAULT_LIMIT = 12;

const PRICE_TIERS: PriceTierOption[] = [
  { tier: 1, label: '₦500–₦1,500', shortLabel: '₦' },
  { tier: 2, label: '₦1,500–₦4,000', shortLabel: '₦₦' },
  { tier: 3, label: '₦4,000–₦8,000', shortLabel: '₦₦₦' },
  { tier: 4, label: '₦8,000+', shortLabel: '₦₦₦₦' },
];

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
