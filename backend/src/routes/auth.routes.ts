import { Router, type RequestHandler } from 'express';
import { createAuthController } from '../controllers/auth.controller';
import { createRequireAuth } from '../middleware/auth';
import { noopRateLimiter } from '../middleware/rateLimit';
import type { AuthService } from '../services/auth.service';

export interface AuthRouterLimiters {
  authLimiter?: RequestHandler;
  readLimiter?: RequestHandler;
}

export function createAuthRouter(
  authService: AuthService,
  limiters: AuthRouterLimiters = {},
): Router {
  const router = Router();
  const controller = createAuthController(authService);
  const requireAuth = createRequireAuth(authService);
  const authLimiter = limiters.authLimiter ?? noopRateLimiter;
  const readLimiter = limiters.readLimiter ?? noopRateLimiter;

  router.post('/signup', authLimiter, controller.signup);
  router.post('/login', authLimiter, controller.login);
  router.get('/me', readLimiter, requireAuth, controller.me);

  return router;
}
