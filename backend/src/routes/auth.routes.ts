import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller';
import { createRequireAuth } from '../middleware/auth';
import type { AuthService } from '../services/auth.service';

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();
  const controller = createAuthController(authService);
  const requireAuth = createRequireAuth(authService);

  router.post('/signup', controller.signup);
  router.post('/login', controller.login);
  router.get('/me', requireAuth, controller.me);

  return router;
}
