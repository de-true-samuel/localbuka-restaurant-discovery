import crypto from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../utils/logger';

export const requestIdMiddleware: RequestHandler = (req, res, next) => {
  const incomingId = req.header('x-request-id')?.trim();
  const requestId =
    incomingId && /^[a-zA-Z0-9_-]{1,64}$/.test(incomingId)
      ? incomingId
      : `req_${crypto.randomBytes(6).toString('hex')}`;

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info('http_request', {
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
};
