import type { RestaurantsRepository } from '../repositories/restaurants.repo';
import type { ReviewsRepository } from '../repositories/reviews.repo';
import type { CreateReviewResponse, PaginatedResponse, ReviewDto } from '../types/api';
import { decodeReviewCursor, encodeReviewCursor } from '../utils/cursor';
import { AppError } from '../utils/errors';
import type { ReviewsListQuery } from '../validators/restaurants.schema';

export class ReviewsService {
  constructor(
    private readonly restaurantsRepo: RestaurantsRepository,
    private readonly reviewsRepo: ReviewsRepository,
  ) {}

  listForRestaurant(restaurantId: number, query: ReviewsListQuery): PaginatedResponse<ReviewDto> {
    if (!this.restaurantsRepo.existsById(restaurantId)) {
      throw AppError.restaurantNotFound();
    }

    const decodedCursor = query.cursor ? decodeReviewCursor(query.cursor) : null;
    const rows = this.reviewsRepo.findByRestaurantId(restaurantId, decodedCursor, query.limit + 1);
    const hasMore = rows.length > query.limit;
    const data = hasMore ? rows.slice(0, query.limit) : rows;

    let nextCursor: string | null = null;
    if (hasMore && data.length > 0) {
      const last = data[data.length - 1];
      nextCursor = encodeReviewCursor({
        v: 1,
        createdAt: last.createdAt,
        id: last.id,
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

  createForRestaurant(params: {
    restaurantId: number;
    userId: number;
    rating: number;
    comment: string;
  }): CreateReviewResponse {
    if (!this.restaurantsRepo.existsById(params.restaurantId)) {
      throw AppError.restaurantNotFound();
    }

    return this.reviewsRepo.createWithAggregateUpdate(params);
  }
}
