import { Router } from 'express';
import type { SqliteDatabase } from '../db/connection';
import { createHealthController } from '../controllers/health.controller';

export function createHealthRouter(db: SqliteDatabase): Router {
  const router = Router();
  router.get('/', createHealthController(db));
  return router;
}
