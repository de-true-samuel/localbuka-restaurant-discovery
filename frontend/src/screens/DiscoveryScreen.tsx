import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActiveFilterChips } from '../components/ActiveFilterChips';
import { FilterControlsBar } from '../components/FilterControlsBar';
import { FilterModal } from '../components/FilterModal';
import { RestaurantList } from '../components/RestaurantList';
import { SearchHeader } from '../components/SearchHeader';
import { ErrorView, LoadingView } from '../components/StateViews';
import { useFilterOptions } from '../hooks/useFilterOptions';
import {
  useRestaurantsDiscovery,
  type RestaurantSummaryPatch,
} from '../hooks/useRestaurantsDiscovery';
import { useUserLocation } from '../hooks/useUserLocation';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';
import { formatRelativeDate } from '../utils/format';
import type { RestaurantSort } from '../utils/queryParams';

interface DiscoveryScreenProps {
  onPressRestaurant?: (restaurant: RestaurantSummary) => void;
  authSlot?: ReactNode;
  summaryPatch?: RestaurantSummaryPatch | null;
}

export function DiscoveryScreen({
  onPressRestaurant,
  authSlot,
  summaryPatch = null,
}: DiscoveryScreenProps) {
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const { options: filterOptions } = useFilterOptions();
  const discovery = useRestaurantsDiscovery();
  const userLocation = useUserLocation();

  const handleChangeSort = (nextSort: RestaurantSort) => {
    if (nextSort !== 'distance') {
      userLocation.clearLocationError();
      discovery.setSort(nextSort);
      return;
    }
    if (userLocation.coords) {
      discovery.setDistanceSort(userLocation.coords);
      return;
    }
    void userLocation.requestLocation().then((coords) => {
      if (coords) {
        discovery.setDistanceSort(coords);
      }
    });
  };

  const { applyRestaurantSummaryUpdate } = discovery;
  useEffect(() => {
    if (summaryPatch) {
      applyRestaurantSummaryUpdate(summaryPatch);
    }
  }, [summaryPatch, applyRestaurantSummaryUpdate]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <SearchHeader
        value={discovery.searchInput}
        onChangeText={discovery.setSearchInput}
        onClear={() => discovery.setSearchInput('')}
        rightSlot={authSlot}
      />

      <FilterControlsBar
        activeFilterCount={discovery.activeFilterCount}
        sort={discovery.sort}
        isLocating={userLocation.isLocating}
        onOpenFilters={() => setFilterModalVisible(true)}
        onChangeSort={handleChangeSort}
      />

      {userLocation.locationError ? (
        <View style={styles.offlineBanner}>
          <Text
            style={styles.offlineBannerText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {userLocation.locationError}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss location message"
            onPress={userLocation.clearLocationError}
            style={({ pressed }) => [styles.offlineRetryButton, pressed && styles.retryPressed]}
          >
            <Text style={styles.offlineRetryText}>Dismiss</Text>
          </Pressable>
        </View>
      ) : null}

      <ActiveFilterChips
        filters={discovery.appliedFilters}
        options={filterOptions}
        onRemoveChip={discovery.removeFilterChip}
        onClearAll={discovery.clearAllFilters}
      />

      <View style={styles.body}>
        {discovery.isInitialLoading ? (
          <LoadingView />
        ) : discovery.error && discovery.items.length === 0 ? (
          <ErrorView message={discovery.error} onAction={discovery.retryInitial} />
        ) : (
          <>
            {discovery.error ? (
              <View style={styles.errorBanner}>
                <Text
                  style={styles.errorBannerText}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {discovery.error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry"
                  accessibilityHint="Retries refreshing restaurant results"
                  onPress={discovery.refresh}
                  style={({ pressed }) => [styles.retryButton, pressed && styles.retryPressed]}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            ) : discovery.isShowingCached ? (
              <View style={styles.offlineBanner}>
                <Text
                  style={styles.offlineBannerText}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {discovery.cachedAt
                    ? `Showing cached results (offline) • Saved ${formatRelativeDate(discovery.cachedAt)}`
                    : 'Showing cached results (offline)'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry"
                  accessibilityHint="Retries loading live restaurant results"
                  onPress={discovery.refresh}
                  style={({ pressed }) => [
                    styles.offlineRetryButton,
                    pressed && styles.retryPressed,
                  ]}
                >
                  <Text style={styles.offlineRetryText}>Retry</Text>
                </Pressable>
              </View>
            ) : null}
            <RestaurantList
              items={discovery.items}
              onPressCard={onPressRestaurant}
              isRefreshing={discovery.isRefreshing}
              onRefresh={discovery.refresh}
              isLoadingMore={discovery.isLoadingMore}
              loadMoreError={discovery.loadMoreError}
              onLoadMore={() => void discovery.loadMore()}
              onRetryLoadMore={() => void discovery.retryLoadMore()}
              emptyActionLabel="Clear All Filters"
              onEmptyAction={discovery.clearAllFilters}
            />
          </>
        )}
      </View>

      <FilterModal
        visible={filterModalVisible}
        initialFilters={discovery.appliedFilters}
        options={filterOptions}
        onApply={discovery.applyFilters}
        onClose={() => setFilterModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorBannerText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  retryButton: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryPressed: {
    opacity: 0.85,
  },
  retryText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '700',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  offlineBannerText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
    flex: 1,
  },
  offlineRetryButton: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.warning,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineRetryText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '700',
  },
});
