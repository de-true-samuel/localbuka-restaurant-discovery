import { FlatList, StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';
import { RestaurantCard } from './RestaurantCard';
import { EmptyView } from './StateViews';

interface RestaurantListProps {
  items: RestaurantSummary[];
  onPressCard?: (restaurant: RestaurantSummary) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

export function RestaurantList({
  items,
  onPressCard,
  emptyTitle = 'No restaurants available',
  emptyMessage = 'Check back shortly for local favorites.',
  emptyActionLabel,
  onEmptyAction,
}: RestaurantListProps) {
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
      ListEmptyComponent={
        <EmptyView
          title={emptyTitle}
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      }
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
});
