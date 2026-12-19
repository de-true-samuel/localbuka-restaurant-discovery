import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { SqliteDatabase } from './db/connection';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createRateLimiters, type RateLimitConfig } from './middleware/rateLimit';
import { requestIdMiddleware } from './middleware/requestId';
import { UsersRepository } from './repositories/users.repo';
import { createAuthRouter } from './routes/auth.routes';
import { createFiltersRouter } from './routes/filters.routes';
import { createHealthRouter } from './routes/health.routes';
import { createRestaurantsRouter } from './routes/restaurants.routes';
import { AuthService, type AuthServiceConfig } from './services/auth.service';

export interface CreateAppOptions {
  db: SqliteDatabase;
  corsOrigins: string[];
  authConfig?: AuthServiceConfig;
  trustProxy?: boolean | number;
  rateLimitConfig?: RateLimitConfig;
}

function resolveAuthConfig(override?: AuthServiceConfig): AuthServiceConfig {
  if (override) {
    return override;
  }
  const jwtSecret = process.env.JWT_SECRET ?? '';
  if (jwtSecret.length === 0) {
    throw new Error('JWT_SECRET must be provided via authConfig or environment');
  }
  return {
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  };
}

export function createApp({
  db,
  corsOrigins,
  authConfig,
  trustProxy = false,
  rateLimitConfig,
}: CreateAppOptions): Express {
  const app = express();
  const allowedOrigins = new Set(corsOrigins);
  const rateLimiters = createRateLimiters(rateLimitConfig);

  app.set('trust proxy', trustProxy);

  const usersRepo = new UsersRepository(db);
  const authService = new AuthService(usersRepo, resolveAuthConfig(authConfig));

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

  app.get('/', (_req, res) => {
    res.status(200).json({
      name: 'LocalBuka Restaurant Discovery API',
      status: 'ok',
      version: 'v1',
      endpoints: {
        health: '/api/v1/health',
        filters: '/api/v1/filters',
        restaurants: '/api/v1/restaurants',
      },
    });
  });

  app.use('/api/v1/health', createHealthRouter(db));
  app.use('/api/v1/filters', createFiltersRouter(db, rateLimiters.readLimiter));
  app.use(
    '/api/v1/auth',
    createAuthRouter(authService, {
      authLimiter: rateLimiters.authLimiter,
      readLimiter: rateLimiters.readLimiter,
    }),
  );
  app.use(
    '/api/v1/restaurants',
    createRestaurantsRouter(db, authService, {
      readLimiter: rateLimiters.readLimiter,
      reviewsLimiter: rateLimiters.reviewsLimiter,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
