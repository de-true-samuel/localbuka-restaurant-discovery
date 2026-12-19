import { Router, type RequestHandler } from 'express';
import { createRestaurantsController } from '../controllers/restaurants.controller';
import { createReviewsController } from '../controllers/reviews.controller';
import type { SqliteDatabase } from '../db/connection';
import { createRequireAuth } from '../middleware/auth';
import { noopRateLimiter } from '../middleware/rateLimit';
import { RestaurantsRepository } from '../repositories/restaurants.repo';
import { ReviewsRepository } from '../repositories/reviews.repo';
import type { AuthService } from '../services/auth.service';
import { RestaurantsService } from '../services/restaurants.service';
import { ReviewsService } from '../services/reviews.service';

export interface RestaurantsRouterLimiters {
  readLimiter?: RequestHandler;
  reviewsLimiter?: RequestHandler;
}

export function createRestaurantsRouter(
  db: SqliteDatabase,
  authService: AuthService,
  limiters: RestaurantsRouterLimiters = {},
): Router {
  const router = Router();
  const restaurantsRepo = new RestaurantsRepository(db);
  const reviewsRepo = new ReviewsRepository(db);
  const restaurantsService = new RestaurantsService(restaurantsRepo);
  const reviewsService = new ReviewsService(restaurantsRepo, reviewsRepo);
  const restaurantsController = createRestaurantsController(restaurantsService);
  const reviewsController = createReviewsController(reviewsService);
  const requireAuth = createRequireAuth(authService);
  const readLimiter = limiters.readLimiter ?? noopRateLimiter;
  const reviewsLimiter = limiters.reviewsLimiter ?? noopRateLimiter;

  router.get('/', readLimiter, restaurantsController.list);
  router.get('/:id', readLimiter, restaurantsController.getById);
  router.get('/:id/reviews', readLimiter, reviewsController.list);
  router.post('/:id/reviews', reviewsLimiter, requireAuth, reviewsController.create);

  return router;
}
