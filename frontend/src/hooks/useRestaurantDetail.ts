import { useCallback, useEffect, useState } from 'react';
import { AppApiError } from '../services/apiClient';
import { fetchRestaurantDetail, fetchRestaurantReviews } from '../services/restaurantsApi';
import type { RestaurantDetail, Review } from '../types/api';

function toMessage(err: unknown, fallback: string): string {
  return err instanceof AppApiError ? err.message : fallback;
}

export function useRestaurantDetail(restaurantId: number) {
  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(true);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const loadDetail = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoadingDetail(true);
      setDetailError(null);
      try {
        const data = await fetchRestaurantDetail(restaurantId, { signal });
        setRestaurant(data);
      } catch (err) {
        if (signal?.aborted) {
          return;
        }
        setDetailError(toMessage(err, 'Could not load restaurant details.'));
      } finally {
        if (!signal?.aborted) {
          setIsLoadingDetail(false);
        }
      }
    },
    [restaurantId],
  );

  const loadReviews = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoadingReviews(true);
      setReviewsError(null);
      try {
        const response = await fetchRestaurantReviews(restaurantId, { signal, limit: 20 });
        setReviews(response.data);
      } catch (err) {
        if (signal?.aborted) {
          return;
        }
        setReviewsError(toMessage(err, 'Could not load reviews.'));
      } finally {
        if (!signal?.aborted) {
          setIsLoadingReviews(false);
        }
      }
    },
    [restaurantId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadDetail(controller.signal);
    void loadReviews(controller.signal);
    return () => controller.abort();
  }, [loadDetail, loadReviews]);

  const applyCreatedReview = useCallback(
    (review: Review, summary: { id: number; rating: number; reviewCount: number }) => {
      setReviews((prev) => [review, ...prev.filter((item) => item.id !== review.id)]);
      setRestaurant((prev) =>
        prev && prev.id === summary.id
          ? { ...prev, rating: summary.rating, reviewCount: summary.reviewCount }
          : prev,
      );
    },
    [],
  );

  return {
    restaurant,
    isLoadingDetail,
    detailError,
    retryDetail: () => void loadDetail(),
    reviews,
    isLoadingReviews,
    reviewsError,
    retryReviews: () => void loadReviews(),
    applyCreatedReview,
  };
}
