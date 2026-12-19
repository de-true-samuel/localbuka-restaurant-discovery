import type { RequestHandler } from 'express';
import type { AuthService } from '../services/auth.service';
import { AppError } from '../utils/errors';
import { parseLoginBody, parseSignupBody } from '../validators/auth.schema';

export function createAuthController(authService: AuthService): {
  signup: RequestHandler;
  login: RequestHandler;
  me: RequestHandler;
} {
  return {
    signup: async (req, res) => {
      const input = parseSignupBody(req.body);
      const result = await authService.signup(input);
      res.status(201).json(result);
    },
    login: async (req, res) => {
      const input = parseLoginBody(req.body);
      const result = await authService.login(input);
      res.status(200).json(result);
    },
    me: (req, res) => {
      if (!req.user) {
        throw AppError.unauthorized();
      }
      const user = authService.me(req.user.id);
      res.status(200).json({ user });
    },
  };
}
