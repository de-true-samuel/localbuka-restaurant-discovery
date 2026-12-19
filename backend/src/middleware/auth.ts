import type { RequestHandler } from 'express';
import type { AuthService } from '../services/auth.service';
import { AppError } from '../utils/errors';

export function createRequireAuth(authService: AuthService): RequestHandler {
  return (req, _res, next) => {
    const header = req.header('authorization');
    if (!header) {
      next(AppError.unauthorized());
      return;
    }

    const parts = header.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
      next(AppError.unauthorized());
      return;
    }

    try {
      const { userId } = authService.verifyToken(parts[1]);
      req.user = { id: userId };
      next();
    } catch (err) {
      next(err);
    }
  };
}
