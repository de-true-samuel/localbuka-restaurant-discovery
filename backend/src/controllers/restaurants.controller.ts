import type { RequestHandler } from 'express';
import type { RestaurantsService } from '../services/restaurants.service';

export function createRestaurantsController(service: RestaurantsService): {
  list: RequestHandler;
} {
  return {
    list: (_req, res) => {
      const result = service.listBasic();
      res.status(200).json(result);
    },
  };
}
