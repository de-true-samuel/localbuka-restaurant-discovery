import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RestaurantList } from '../components/RestaurantList';
import { ErrorView, LoadingView } from '../components/StateViews';
import { fetchRestaurants } from '../services/restaurantsApi';
import { AppApiError } from '../services/apiClient';
import { colors } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';

export function DiscoveryScreen() {
  const [items, setItems] = useState<RestaurantSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadInitial = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetchRestaurants({}, { signal });
      setItems(response.data);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      const message =
        err instanceof AppApiError
          ? err.message
          : 'Could not reach the LocalBuka server. Please try again.';
      setErrorMessage(message);
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadInitial(controller.signal);
    return () => controller.abort();
  }, [loadInitial]);

  return (
    <View style={styles.container}>
      {isLoading ? (
        <LoadingView />
      ) : errorMessage ? (
        <ErrorView message={errorMessage} onAction={() => void loadInitial()} />
      ) : (
        <RestaurantList items={items} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
