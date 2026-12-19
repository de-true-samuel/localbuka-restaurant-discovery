import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ERROR_CODES, type ErrorResponseEnvelope } from '../utils/errors';

export interface RateLimitTierConfig {
  windowMs: number;
  limit: number;
}

export interface RateLimitConfig {
  enabled?: boolean;
  auth?: Partial<RateLimitTierConfig>;
  reviews?: Partial<RateLimitTierConfig>;
  read?: Partial<RateLimitTierConfig>;
}

export interface TieredRateLimiters {
  authLimiter: RequestHandler;
  reviewsLimiter: RequestHandler;
  readLimiter: RequestHandler;
}

const DEFAULT_AUTH_LIMIT: RateLimitTierConfig = {
  windowMs: 15 * 60 * 1000,
  limit: 10,
};

const DEFAULT_REVIEWS_LIMIT: RateLimitTierConfig = {
  windowMs: 15 * 60 * 1000,
  limit: 20,
};

const DEFAULT_READ_LIMIT: RateLimitTierConfig = {
  windowMs: 60 * 1000,
  limit: 120,
};

export const noopRateLimiter: RequestHandler = (
  _req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  next();
};

function buildLimiter(config: RateLimitTierConfig): RequestHandler {
  return rateLimit({
    windowMs: config.windowMs,
    limit: config.limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response): void => {
      const payload: ErrorResponseEnvelope = {
        error: {
          code: ERROR_CODES.RATE_LIMITED,
          message: 'Too many requests. Please try again later.',
          requestId: req.requestId ?? 'req_unknown',
        },
      };
      res.status(429).json(payload);
    },
  });
}

export function createRateLimiters(config?: RateLimitConfig): TieredRateLimiters {
  if (config?.enabled === false) {
    return {
      authLimiter: noopRateLimiter,
      reviewsLimiter: noopRateLimiter,
      readLimiter: noopRateLimiter,
    };
  }

  return {
    authLimiter: buildLimiter({ ...DEFAULT_AUTH_LIMIT, ...config?.auth }),
    reviewsLimiter: buildLimiter({ ...DEFAULT_REVIEWS_LIMIT, ...config?.reviews }),
    readLimiter: buildLimiter({ ...DEFAULT_READ_LIMIT, ...config?.read }),
  };
}
