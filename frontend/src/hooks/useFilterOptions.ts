import { useCallback, useEffect, useState } from 'react';
import { AppApiError } from '../services/apiClient';
import { fetchFilterOptions } from '../services/restaurantsApi';
import type { FilterOptionsResponse } from '../types/api';

export function useFilterOptions() {
  const [options, setOptions] = useState<FilterOptionsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchFilterOptions({ signal });
      setOptions(data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setError(
        err instanceof AppApiError ? err.message : 'Unable to load filter options.',
      );
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return {
    options,
    isLoading,
    error,
    retry: () => void load(),
  };
}
