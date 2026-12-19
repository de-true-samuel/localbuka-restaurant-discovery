import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppApiError } from '../services/apiClient';
import { readDiscoveryCache, saveDiscoveryCache } from '../services/discoveryCache';
import { fetchRestaurants } from '../services/restaurantsApi';
import type { RestaurantSummary } from '../types/api';
import {
  cloneFilters,
  countActiveFilters,
  EMPTY_FILTERS,
  type RestaurantFilters,
  type RestaurantSort,
} from '../utils/queryParams';
import { useDebounce } from './useDebounce';

const PAGE_LIMIT = 12;

export type FilterChip =
  | { key: string; kind: 'cuisine'; value: string; label: string }
  | { key: string; kind: 'priceTier'; value: 1 | 2 | 3 | 4; label: string }
  | { key: string; kind: 'minRating'; value: number; label: string }
  | { key: string; kind: 'dietary'; value: string; label: string }
  | { key: string; kind: 'openNow'; value: true; label: string };

export interface RestaurantSummaryPatch {
  id: number;
  rating: number;
  reviewCount: number;
}

function appendUniqueById(
  existing: RestaurantSummary[],
  incoming: RestaurantSummary[],
): RestaurantSummary[] {
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

function toErrorMessage(err: unknown): string {
  if (err instanceof AppApiError) {
    return err.message;
  }
  return 'Could not reach the LocalBuka server. Please try again.';
}

export function useRestaurantsDiscovery() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [appliedFilters, setAppliedFilters] = useState<RestaurantFilters>(() =>
    cloneFilters(EMPTY_FILTERS),
  );
  const [sort, setSort] = useState<RestaurantSort>('rating');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [items, setItems] = useState<RestaurantSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [isShowingCached, setIsShowingCached] = useState(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);

  const activeRequestRef = useRef<AbortController | null>(null);
  const paginationRequestRef = useRef<AbortController | null>(null);
  const isFetchingNextRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const isShowingCachedRef = useRef(false);

  const activeFilterCount = useMemo(
    () => countActiveFilters(appliedFilters),
    [appliedFilters],
  );

  const isDefaultUnfilteredQuery =
    debouncedSearch.trim().length === 0 && activeFilterCount === 0 && sort === 'rating';

  const fetchFirstPage = useCallback(
    async (mode: 'initial' | 'refresh') => {
      activeRequestRef.current?.abort();
      paginationRequestRef.current?.abort();
      isFetchingNextRef.current = false;

      const controller = new AbortController();
      activeRequestRef.current = controller;

      setLoadMoreError(null);
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setError(null);
        // Only show full-screen loading on first load; keep visible list during live search/filter edits.
        if (!hasLoadedOnceRef.current) {
          setIsInitialLoading(true);
        }
      }

      try {
        const response = await fetchRestaurants(
          {
            q: debouncedSearch,
            filters: appliedFilters,
            sort,
            lat: userCoords?.lat,
            lng: userCoords?.lng,
            limit: PAGE_LIMIT,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        hasLoadedOnceRef.current = true;
        isShowingCachedRef.current = false;
        setItems(response.data);
        setNextCursor(response.pageInfo.nextCursor);
        setHasMore(response.pageInfo.hasMore);
        setError(null);
        setIsShowingCached(false);
        setCachedAt(null);

        if (isDefaultUnfilteredQuery) {
          void saveDiscoveryCache(response.data);
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        const isNetworkFailure = err instanceof AppApiError && err.isNetworkError;
        if (isNetworkFailure && !hasLoadedOnceRef.current && isDefaultUnfilteredQuery) {
          const cached = await readDiscoveryCache();
          if (controller.signal.aborted) {
            return;
          }
          if (cached && cached.items.length > 0) {
            isShowingCachedRef.current = true;
            setItems(cached.items);
            setNextCursor(null);
            setHasMore(false);
            setIsShowingCached(true);
            setCachedAt(cached.savedAt);
            setError(null);
            return;
          }
        }

        if (isNetworkFailure && isShowingCachedRef.current) {
          // Keep the offline cached banner and items visible on failed retry.
          setError(null);
          return;
        }

        setError(toErrorMessage(err));
      } finally {
        if (activeRequestRef.current === controller) {
          activeRequestRef.current = null;
          setIsInitialLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [appliedFilters, debouncedSearch, isDefaultUnfilteredQuery, sort, userCoords],
  );

  useEffect(() => {
    void fetchFirstPage('initial');
    return () => {
      activeRequestRef.current?.abort();
      paginationRequestRef.current?.abort();
    };
  }, [fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || isFetchingNextRef.current || isInitialLoading || isRefreshing) {
      return;
    }

    isFetchingNextRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    const controller = new AbortController();
    paginationRequestRef.current = controller;

    try {
      const response = await fetchRestaurants(
        {
          q: debouncedSearch,
          filters: appliedFilters,
          sort,
          lat: userCoords?.lat,
          lng: userCoords?.lng,
          limit: PAGE_LIMIT,
          cursor: nextCursor,
        },
        { signal: controller.signal },
      );

      if (controller.signal.aborted) {
        return;
      }

      setItems((prev) => appendUniqueById(prev, response.data));
      setNextCursor(response.pageInfo.nextCursor);
      setHasMore(response.pageInfo.hasMore);
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      // Keep already-loaded page 1+ items visible and show inline retry footer.
      setLoadMoreError(toErrorMessage(err));
    } finally {
      if (paginationRequestRef.current === controller) {
        paginationRequestRef.current = null;
        isFetchingNextRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [appliedFilters, debouncedSearch, hasMore, isInitialLoading, isRefreshing, nextCursor, sort, userCoords]);

  const applyFilters = useCallback((next: RestaurantFilters) => {
    setAppliedFilters(cloneFilters(next));
  }, []);

  const removeFilterChip = useCallback((chip: FilterChip) => {
    setAppliedFilters((prev) => {
      switch (chip.kind) {
        case 'cuisine':
          return { ...prev, cuisines: prev.cuisines.filter((c) => c !== chip.value) };
        case 'priceTier':
          return { ...prev, priceTiers: prev.priceTiers.filter((t) => t !== chip.value) };
        case 'minRating':
          return { ...prev, minRating: null };
        case 'dietary':
          return { ...prev, dietary: prev.dietary.filter((d) => d !== chip.value) };
        case 'openNow':
          return { ...prev, openNow: false };
      }
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchInput('');
    setAppliedFilters(cloneFilters(EMPTY_FILTERS));
  }, []);

  const retryInitial = useCallback(() => {
    hasLoadedOnceRef.current = false;
    void fetchFirstPage('initial');
  }, [fetchFirstPage]);

  const refresh = useCallback(() => {
    void fetchFirstPage('refresh');
  }, [fetchFirstPage]);

  const applyRestaurantSummaryUpdate = useCallback((patch: RestaurantSummaryPatch) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === patch.id
          ? { ...item, rating: patch.rating, reviewCount: patch.reviewCount }
          : item,
      ),
    );
  }, []);

  const setDistanceSort = useCallback((coords: { lat: number; lng: number }) => {
    setUserCoords(coords);
    setSort('distance');
  }, []);

  return {
    searchInput,
    setSearchInput,
    debouncedSearch,
    appliedFilters,
    activeFilterCount,
    applyFilters,
    removeFilterChip,
    clearAllFilters,
    sort,
    setSort,
    setDistanceSort,
    userCoords,
    items,
    hasMore,
    isInitialLoading,
    isRefreshing,
    isLoadingMore,
    error,
    loadMoreError,
    isShowingCached,
    cachedAt,
    refresh,
    loadMore,
    retryInitial,
    retryLoadMore: loadMore,
    applyRestaurantSummaryUpdate,
  };
}
