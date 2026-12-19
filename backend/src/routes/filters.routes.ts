import { Router, type RequestHandler } from 'express';
import { createRestaurantsController } from '../controllers/restaurants.controller';
import type { SqliteDatabase } from '../db/connection';
import { noopRateLimiter } from '../middleware/rateLimit';
import { RestaurantsRepository } from '../repositories/restaurants.repo';
import { RestaurantsService } from '../services/restaurants.service';

export function createFiltersRouter(
  db: SqliteDatabase,
  readLimiter: RequestHandler = noopRateLimiter,
): Router {
  const router = Router();
  const repo = new RestaurantsRepository(db);
  const service = new RestaurantsService(repo);
  const controller = createRestaurantsController(service);

  router.get('/', readLimiter, controller.filters);

  return router;
}
