import { AppApiError, apiRequest, setApiTokenGetter } from '../src/services/apiClient';

describe('NFR-6: apiClient wrapper', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setApiTokenGetter(() => null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('returns parsed JSON and attaches Authorization header when token exists', async () => {
    setApiTokenGetter(() => 'jwt-token-123');
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json; charset=utf-8' },
      json: async () => ({ status: 'ok', database: 'connected' }),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const result = await apiRequest<{ status: string }>('/health');

    expect(result).toEqual({ status: 'ok', database: 'connected' });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt-token-123');
  });

  it('parses uniform backend error envelope into AppApiError', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: { get: () => 'application/json' },
      json: async () => ({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid query parameters',
          fieldErrors: { minRating: ['Must be between 0 and 5'] },
          requestId: 'req_abc',
        },
      }),
    }) as unknown as typeof fetch;

    await expect(apiRequest('/restaurants?minRating=9')).rejects.toMatchObject({
      name: 'AppApiError',
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid query parameters',
      fieldErrors: { minRating: ['Must be between 0 and 5'] },
      requestId: 'req_abc',
      isNetworkError: false,
    });
  });

  it('maps fetch rejection to NETWORK_ERROR AppApiError', async () => {
    globalThis.fetch = jest
      .fn()
      .mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;

    try {
      await apiRequest('/health');
      throw new Error('Expected apiRequest to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AppApiError);
      const apiErr = err as AppApiError;
      expect(apiErr.code).toBe('NETWORK_ERROR');
      expect(apiErr.isNetworkError).toBe(true);
      expect(apiErr.isTimeout).toBe(false);
    }
  });

  it('aborts and throws TIMEOUT AppApiError after 10 seconds', async () => {
    jest.useFakeTimers();

    globalThis.fetch = jest.fn().mockImplementation((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new Error('Aborted'));
        });
      });
    }) as unknown as typeof fetch;

    const promise = apiRequest('/health', { timeoutMs: 10_000 });
    jest.advanceTimersByTime(10_000);

    await expect(promise).rejects.toMatchObject({
      name: 'AppApiError',
      code: 'TIMEOUT',
      isNetworkError: true,
      isTimeout: true,
    });
  });
});
