import type { RequestHandler } from 'express';
import type { ReviewsService } from '../services/reviews.service';
import { parsePositiveIntId, parseReviewsListQuery } from '../validators/restaurants.schema';

export function createReviewsController(service: ReviewsService): {
  list: RequestHandler;
} {
  return {
    list: (req, res) => {
      const restaurantId = parsePositiveIntId(req.params.id, 'id');
      const query = parseReviewsListQuery(req.query as Record<string, unknown>);
      const result = service.listForRestaurant(restaurantId, query);
      res.status(200).json(result);
    },
  };
}
