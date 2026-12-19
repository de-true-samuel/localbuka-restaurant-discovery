import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { FilterChip } from '../hooks/useRestaurantsDiscovery';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { FilterOptionsResponse } from '../types/api';
import { formatPriceTier } from '../utils/format';
import type { RestaurantFilters } from '../utils/queryParams';

interface ActiveFilterChipsProps {
  filters: RestaurantFilters;
  options: FilterOptionsResponse | null;
  onRemoveChip: (chip: FilterChip) => void;
  onClearAll: () => void;
}

export function ActiveFilterChips({
  filters,
  options,
  onRemoveChip,
  onClearAll,
}: ActiveFilterChipsProps) {
  const chips = useMemo<FilterChip[]>(() => {
    const cuisineNames = new Map(options?.cuisines.map((c) => [c.slug, c.name]) ?? []);
    const dietaryNames = new Map(options?.dietaryOptions.map((d) => [d.slug, d.name]) ?? []);

    const list: FilterChip[] = [];

    for (const slug of filters.cuisines) {
      list.push({
        key: `cuisine:${slug}`,
        kind: 'cuisine',
        value: slug,
        label: cuisineNames.get(slug) ?? slug,
      });
    }

    for (const tier of filters.priceTiers) {
      list.push({
        key: `price:${tier}`,
        kind: 'priceTier',
        value: tier,
        label: formatPriceTier(tier),
      });
    }

    if (filters.minRating !== null) {
      list.push({
        key: `rating:${filters.minRating}`,
        kind: 'minRating',
        value: filters.minRating,
        label: `${filters.minRating.toFixed(1)}+`,
      });
    }

    for (const slug of filters.dietary) {
      list.push({
        key: `dietary:${slug}`,
        kind: 'dietary',
        value: slug,
        label: dietaryNames.get(slug) ?? slug,
      });
    }

    if (filters.openNow) {
      list.push({
        key: 'openNow:true',
        kind: 'openNow',
        value: true,
        label: 'Open now',
      });
    }

    return list;
  }, [filters, options]);

  if (chips.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {chips.map((chip) => (
          <Pressable
            key={chip.key}
            accessibilityRole="button"
            accessibilityLabel={`Remove filter ${chip.label}`}
            accessibilityHint="Removes this active filter"
            onPress={() => onRemoveChip(chip)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>{chip.label} ×</Text>
          </Pressable>
        ))}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear all filters"
          accessibilityHint="Removes all active filters"
          onPress={onClearAll}
          style={({ pressed }) => [styles.clearAllChip, pressed && styles.pressed]}
        >
          <Text style={styles.clearAllText}>Clear all</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  clearAllChip: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearAllText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
