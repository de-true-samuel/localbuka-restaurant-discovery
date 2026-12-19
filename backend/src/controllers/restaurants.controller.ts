import type { RequestHandler } from 'express';
import type { RestaurantsService } from '../services/restaurants.service';
import {
  parsePositiveIntId,
  parseRestaurantListQuery,
} from '../validators/restaurants.schema';

export function createRestaurantsController(service: RestaurantsService): {
  list: RequestHandler;
  filters: RequestHandler;
  getById: RequestHandler;
} {
  return {
    list: (req, res) => {
      const query = parseRestaurantListQuery(req.query as Record<string, unknown>);
      const result = service.list(query);
      res.status(200).json(result);
    },
    filters: (_req, res) => {
      const result = service.getFilters();
      res.status(200).json(result);
    },
    getById: (req, res) => {
      const id = parsePositiveIntId(req.params.id, 'id');
      const result = service.getById(id);
      res.status(200).json(result);
    },
  };
}
