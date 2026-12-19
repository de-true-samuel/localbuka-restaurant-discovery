import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { FilterOptionsResponse } from '../types/api';
import { cloneFilters, EMPTY_FILTERS, type RestaurantFilters } from '../utils/queryParams';

interface FilterModalProps {
  visible: boolean;
  initialFilters: RestaurantFilters;
  options: FilterOptionsResponse | null;
  onApply: (next: RestaurantFilters) => void;
  onClose: () => void;
}

const RATING_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Any', value: null },
  { label: '3.5+', value: 3.5 },
  { label: '4.0+', value: 4.0 },
  { label: '4.5+', value: 4.5 },
];

export function FilterModal({
  visible,
  initialFilters,
  options,
  onApply,
  onClose,
}: FilterModalProps) {
  const [draft, setDraft] = useState<RestaurantFilters>(() => cloneFilters(initialFilters));

  useEffect(() => {
    if (visible) {
      setDraft(cloneFilters(initialFilters));
    }
  }, [visible, initialFilters]);

  const toggleCuisine = (slug: string) => {
    setDraft((prev) => ({
      ...prev,
      cuisines: prev.cuisines.includes(slug)
        ? prev.cuisines.filter((item) => item !== slug)
        : [...prev.cuisines, slug],
    }));
  };

  const togglePriceTier = (tier: 1 | 2 | 3 | 4) => {
    setDraft((prev) => ({
      ...prev,
      priceTiers: prev.priceTiers.includes(tier)
        ? prev.priceTiers.filter((item) => item !== tier)
        : [...prev.priceTiers, tier],
    }));
  };

  const toggleDietary = (slug: string) => {
    setDraft((prev) => ({
      ...prev,
      dietary: prev.dietary.includes(slug)
        ? prev.dietary.filter((item) => item !== slug)
        : [...prev.dietary, slug],
    }));
  };

  const handleReset = () => {
    setDraft(cloneFilters(EMPTY_FILTERS));
  };

  const handleApply = () => {
    onApply(cloneFilters(draft));
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Filters
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close filters without applying"
            onPress={onClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Open Status
            </Text>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Open now only</Text>
              <Switch
                accessibilityLabel="Filter open restaurants only"
                accessibilityHint="Toggles showing only currently open restaurants"
                accessibilityState={{ checked: draft.openNow }}
                value={draft.openNow}
                onValueChange={(value) => setDraft((prev) => ({ ...prev, openNow: value }))}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Minimum Rating
            </Text>
            <View style={styles.chipWrap}>
              {RATING_OPTIONS.map((option) => {
                const selected = draft.minRating === option.value;
                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Minimum rating ${option.label}`}
                    onPress={() => setDraft((prev) => ({ ...prev, minRating: option.value }))}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {options?.priceTiers && options.priceTiers.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Price Tier (Naira)
              </Text>
              <View style={styles.chipWrap}>
                {options.priceTiers.map((tierOption) => {
                  const selected = draft.priceTiers.includes(tierOption.tier);
                  return (
                    <Pressable
                      key={tierOption.tier}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Price tier ${tierOption.shortLabel}, ${tierOption.label}`}
                      onPress={() => togglePriceTier(tierOption.tier)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {`${tierOption.shortLabel}  ${tierOption.label}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {options?.cuisines && options.cuisines.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Cuisines
              </Text>
              <View style={styles.chipWrap}>
                {options.cuisines.map((cuisine) => {
                  const selected = draft.cuisines.includes(cuisine.slug);
                  return (
                    <Pressable
                      key={cuisine.slug}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Cuisine ${cuisine.name}`}
                      onPress={() => toggleCuisine(cuisine.slug)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {cuisine.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {options?.dietaryOptions && options.dietaryOptions.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Dietary Options
              </Text>
              <View style={styles.chipWrap}>
                {options.dietaryOptions.map((option) => {
                  const selected = draft.dietary.includes(option.slug);
                  return (
                    <Pressable
                      key={option.slug}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Dietary option ${option.name}`}
                      onPress={() => toggleDietary(option.slug)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {option.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset draft filters"
            onPress={handleReset}
            style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
          >
            <Text style={styles.resetButtonText}>Reset</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Apply filters"
            onPress={handleApply}
            style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}
          >
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  closeButton: {
    minHeight: layout.minTapTarget,
    minWidth: layout.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  closeText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTapTarget,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchLabel: {
    ...typography.body,
    color: colors.text,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  resetButton: {
    flex: 1,
    minHeight: layout.minTapTarget,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  applyButton: {
    flex: 2,
    minHeight: layout.minTapTarget,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.surface,
  },
  pressed: {
    opacity: 0.85,
  },
});
