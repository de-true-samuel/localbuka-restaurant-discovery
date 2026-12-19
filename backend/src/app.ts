import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { SqliteDatabase } from './db/connection';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestIdMiddleware } from './middleware/requestId';
import { createFiltersRouter } from './routes/filters.routes';
import { createHealthRouter } from './routes/health.routes';
import { createRestaurantsRouter } from './routes/restaurants.routes';

export interface CreateAppOptions {
  db: SqliteDatabase;
  corsOrigins: string[];
}

export function createApp({ db, corsOrigins }: CreateAppOptions): Express {
  const app = express();
  const allowedOrigins = new Set(corsOrigins);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1/health', createHealthRouter(db));
  app.use('/api/v1/filters', createFiltersRouter(db));
  app.use('/api/v1/restaurants', createRestaurantsRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
