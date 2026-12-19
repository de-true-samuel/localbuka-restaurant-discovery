import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';
import { RestaurantCard } from './RestaurantCard';
import { EmptyView } from './StateViews';

interface RestaurantListProps {
  items: RestaurantSummary[];
  onPressCard?: (restaurant: RestaurantSummary) => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  isLoadingMore?: boolean;
  loadMoreError?: string | null;
  onLoadMore?: () => void;
  onRetryLoadMore?: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

export function RestaurantList({
  items,
  onPressCard,
  isRefreshing = false,
  onRefresh,
  isLoadingMore = false,
  loadMoreError = null,
  onLoadMore,
  onRetryLoadMore,
  emptyTitle = 'No restaurants match your filters',
  emptyMessage = 'Try removing a filter or changing your search term.',
  emptyActionLabel,
  onEmptyAction,
}: RestaurantListProps) {
  const renderFooter = () => {
    if (isLoadingMore) {
      return (
        <View
          style={styles.footer}
          accessibilityRole="progressbar"
          accessibilityLabel="Loading more restaurants"
          accessibilityState={{ busy: true }}
        >
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.footerText}>Loading more...</Text>
        </View>
      );
    }

    if (loadMoreError) {
      return (
        <View style={styles.footerError}>
          <Text
            style={styles.footerErrorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {loadMoreError}
          </Text>
          {onRetryLoadMore ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading more restaurants"
              onPress={onRetryLoadMore}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }

    return null;
  };

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <RestaurantCard restaurant={item} onPress={onPressCard} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentContainerStyle={[
        styles.contentContainer,
        items.length === 0 && styles.emptyContainer,
      ]}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.4}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
      ListEmptyComponent={
        <EmptyView
          title={emptyTitle}
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      }
      ListFooterComponent={renderFooter}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    padding: spacing.lg,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  separator: {
    height: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  footerText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  footerError: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  footerErrorText: {
    ...typography.caption,
    color: colors.danger,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
