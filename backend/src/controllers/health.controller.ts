import type { RequestHandler } from 'express';
import type { SqliteDatabase } from '../db/connection';
import { logger } from '../utils/logger';

export function createHealthController(db: SqliteDatabase): RequestHandler {
  return (req, res) => {
    const timestamp = new Date().toISOString();
    try {
      db.prepare('SELECT 1').get();
      res.status(200).json({
        status: 'ok',
        database: 'connected',
        timestamp,
      });
    } catch (err) {
      logger.error('health_check_failed', {
        requestId: req.requestId,
        errorMessage: err instanceof Error ? err.message : String(err),
      });
      res.status(503).json({
        status: 'error',
        database: 'disconnected',
        timestamp,
      });
    }
  };
}
