import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import { SORT_OPTIONS, type RestaurantSort } from '../utils/queryParams';

interface FilterControlsBarProps {
  activeFilterCount: number;
  sort: RestaurantSort;
  isLocating?: boolean;
  onOpenFilters: () => void;
  onChangeSort: (sort: RestaurantSort) => void;
}

export function FilterControlsBar({
  activeFilterCount,
  sort,
  isLocating = false,
  onOpenFilters,
  onChangeSort,
}: FilterControlsBarProps) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Open filters'
          }
          accessibilityHint="Opens filter options modal"
          onPress={onOpenFilters}
          style={({ pressed }) => [
            styles.filterButton,
            activeFilterCount > 0 && styles.filterButtonActive,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.filterButtonText,
              activeFilterCount > 0 && styles.filterButtonTextActive,
            ]}
          >
            {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
          </Text>
        </Pressable>

        <View style={styles.divider} />

        {SORT_OPTIONS.map((option) => {
          const isSelected = option.value === sort;
          const isBusy = option.value === 'distance' && isLocating;
          const displayLabel = isBusy ? 'Locating...' : option.label;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, busy: isBusy, disabled: isBusy }}
              accessibilityLabel={`Sort by ${option.label}`}
              accessibilityHint={`Sorts restaurants by ${option.label}`}
              disabled={isBusy}
              onPress={() => onChangeSort(option.value)}
              style={({ pressed }) => [
                styles.sortPill,
                isSelected && styles.sortPillSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.sortText, isSelected && styles.sortTextSelected]}>
                {displayLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  filterButton: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  filterButtonText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text,
  },
  filterButtonTextActive: {
    color: colors.primary,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  sortPill: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortPillSelected: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  sortText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  sortTextSelected: {
    color: colors.surface,
  },
  pressed: {
    opacity: 0.85,
  },
});
