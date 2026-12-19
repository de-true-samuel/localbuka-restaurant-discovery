import { API_BASE_URL } from '../config/env';
import type { ErrorResponseEnvelope, FieldErrors } from '../types/api';

const REQUEST_TIMEOUT_MS = 10_000;

export class AppApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: FieldErrors;
  public readonly requestId?: string;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    fieldErrors?: FieldErrors;
    requestId?: string;
    isNetworkError?: boolean;
    isTimeout?: boolean;
  }) {
    super(params.message);
    this.name = 'AppApiError';
    this.status = params.status;
    this.code = params.code;
    this.fieldErrors = params.fieldErrors;
    this.requestId = params.requestId;
    this.isNetworkError = Boolean(params.isNetworkError);
    this.isTimeout = Boolean(params.isTimeout);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

type TokenGetter = () => string | null;

let tokenGetter: TokenGetter = () => null;

export function setApiTokenGetter(getter: TokenGetter): void {
  tokenGetter = getter;
}

function isErrorEnvelope(value: unknown): value is ErrorResponseEnvelope {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  const errorObj = (value as Record<string, unknown>).error;
  if (errorObj === null || typeof errorObj !== 'object') {
    return false;
  }
  const record = errorObj as Record<string, unknown>;
  return typeof record.code === 'string' && typeof record.message === 'string';
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal: externalSignal, timeoutMs = REQUEST_TIMEOUT_MS, headers } = options;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = (): void => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutHandle);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = tokenGetter();
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  try {
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload: unknown = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      if (isErrorEnvelope(payload)) {
        throw new AppApiError({
          status: response.status,
          code: payload.error.code,
          message: payload.error.message,
          fieldErrors: payload.error.fieldErrors,
          requestId: payload.error.requestId,
        });
      }
      throw new AppApiError({
        status: response.status,
        code: 'HTTP_ERROR',
        message: `Request failed with status ${response.status}`,
      });
    }

    return payload as T;
  } catch (err) {
    if (err instanceof AppApiError) {
      throw err;
    }
    if (timedOut) {
      throw new AppApiError({
        status: 0,
        code: 'TIMEOUT',
        message: 'The server took too long to respond. Please try again.',
        isNetworkError: true,
        isTimeout: true,
      });
    }
    if (externalSignal?.aborted) {
      throw err;
    }
    throw new AppApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the LocalBuka server. Check your connection and try again.',
      isNetworkError: true,
    });
  } finally {
    clearTimeout(timeoutHandle);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', forwardAbort);
    }
  }
}
