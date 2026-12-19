import type { RequestHandler } from 'express';
import type { ReviewsService } from '../services/reviews.service';
import { AppError } from '../utils/errors';
import { parsePositiveIntId, parseReviewsListQuery } from '../validators/restaurants.schema';
import { parseCreateReviewBody } from '../validators/reviews.schema';

export function createReviewsController(service: ReviewsService): {
  list: RequestHandler;
  create: RequestHandler;
} {
  return {
    list: (req, res) => {
      const restaurantId = parsePositiveIntId(req.params.id, 'id');
      const query = parseReviewsListQuery(req.query as Record<string, unknown>);
      const result = service.listForRestaurant(restaurantId, query);
      res.status(200).json(result);
    },
    create: (req, res) => {
      if (!req.user) {
        throw AppError.unauthorized();
      }
      const restaurantId = parsePositiveIntId(req.params.id, 'id');
      const input = parseCreateReviewBody(req.body);
      // Strictly derive userId from verified JWT sub (never from request body).
      const result = service.createForRestaurant({
        restaurantId,
        userId: req.user.id,
        rating: input.rating,
        comment: input.comment,
      });
      res.status(201).json(result);
    },
  };
}
