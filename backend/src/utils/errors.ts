export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_JSON: 'INVALID_JSON',
  INVALID_CURSOR: 'INVALID_CURSOR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  NOT_FOUND: 'NOT_FOUND',
  RESTAURANT_NOT_FOUND: 'RESTAURANT_NOT_FOUND',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export type FieldErrors = Record<string, string[]>;

export interface ErrorResponseEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: FieldErrors;
    requestId: string;
  };
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors?: FieldErrors;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    fieldErrors?: FieldErrors,
    isOperational = true,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static validation(message: string, fieldErrors?: FieldErrors): AppError {
    return new AppError(400, ERROR_CODES.VALIDATION_ERROR, message, fieldErrors);
  }

  static invalidJson(): AppError {
    return new AppError(400, ERROR_CODES.INVALID_JSON, 'Request body must be valid JSON');
  }

  static invalidCursor(): AppError {
    return new AppError(400, ERROR_CODES.INVALID_CURSOR, 'Invalid or expired pagination cursor');
  }

  static unauthorized(message = 'Authentication required'): AppError {
    return new AppError(401, ERROR_CODES.UNAUTHORIZED, message);
  }

  static tokenExpired(): AppError {
    return new AppError(
      401,
      ERROR_CODES.TOKEN_EXPIRED,
      'Your session has expired. Please log in again.',
    );
  }

  static invalidCredentials(): AppError {
    return new AppError(401, ERROR_CODES.INVALID_CREDENTIALS, 'Invalid email or password');
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError(404, ERROR_CODES.NOT_FOUND, message);
  }

  static restaurantNotFound(): AppError {
    return new AppError(404, ERROR_CODES.RESTAURANT_NOT_FOUND, 'Restaurant not found');
  }

  static emailAlreadyExists(): AppError {
    return new AppError(
      409,
      ERROR_CODES.EMAIL_ALREADY_EXISTS,
      'An account with this email already exists',
    );
  }

  static rateLimited(message = 'Too many requests. Please try again later.'): AppError {
    return new AppError(429, ERROR_CODES.RATE_LIMITED, message);
  }

  static internal(message = 'An unexpected error occurred'): AppError {
    return new AppError(500, ERROR_CODES.INTERNAL_ERROR, message, undefined, false);
  }
}
