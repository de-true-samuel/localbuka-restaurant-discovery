import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import {
  AppError,
  ERROR_CODES,
  type ErrorResponseEnvelope,
  type FieldErrors,
} from '../utils/errors';
import { logger } from '../utils/logger';

function zodIssuesToFieldErrors(err: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'root';
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound());
};

export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  const requestId = req.requestId || 'req_unknown';

  let statusCode = 500;
  let payload: ErrorResponseEnvelope['error'] = {
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'An unexpected error occurred',
    requestId,
  };

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    payload = {
      code: err.code,
      message: err.message,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      requestId,
    };
  } else if (err instanceof ZodError) {
    statusCode = 400;
    payload = {
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request input',
      fieldErrors: zodIssuesToFieldErrors(err),
      requestId,
    };
  } else if (err instanceof SyntaxError && 'body' in err) {
    const invalidJson = AppError.invalidJson();
    statusCode = invalidJson.statusCode;
    payload = {
      code: invalidJson.code,
      message: invalidJson.message,
      requestId,
    };
  } else if (
    err !== null &&
    typeof err === 'object' &&
    'type' in err &&
    (err as { type?: unknown }).type === 'entity.too.large'
  ) {
    statusCode = 413;
    payload = {
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Request body exceeds 100kb limit',
      requestId,
    };
  } else {
    logger.error('unhandled_error', {
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      errorName: err instanceof Error ? err.name : typeof err,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
  }

  res.status(statusCode).json({ error: payload });
};
