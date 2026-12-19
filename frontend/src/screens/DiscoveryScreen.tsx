import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { colors } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';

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
        onOpenFilters={() => setFilterModalVisible(true)}
        onChangeSort={discovery.setSort}
      />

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
});
