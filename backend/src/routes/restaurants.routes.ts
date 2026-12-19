import { Router } from 'express';
import { createRestaurantsController } from '../controllers/restaurants.controller';
import type { SqliteDatabase } from '../db/connection';
import { RestaurantsRepository } from '../repositories/restaurants.repo';
import { RestaurantsService } from '../services/restaurants.service';

export function createRestaurantsRouter(db: SqliteDatabase): Router {
  const router = Router();
  const repo = new RestaurantsRepository(db);
  const service = new RestaurantsService(repo);
  const controller = createRestaurantsController(service);

  router.get('/', controller.list);

  return router;
}
