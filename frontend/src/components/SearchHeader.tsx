import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';

interface SearchHeaderProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  rightSlot?: ReactNode;
}

export function SearchHeader({ value, onChangeText, onClear, rightSlot }: SearchHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand} accessibilityRole="header">
          LocalBuka
        </Text>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>

      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Search restaurants, cuisines, dishes..."
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel="Search restaurants, cuisines, or dishes"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.input}
        />
        {value.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            accessibilityHint="Clears the search text"
            onPress={onClear}
            style={({ pressed }) => [styles.clearButton, pressed && styles.clearButtonPressed]}
          >
            <Text style={styles.clearText}>×</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  brand: {
    ...typography.title,
    color: colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    minHeight: layout.minTapTarget,
    paddingLeft: spacing.md,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    minHeight: layout.minTapTarget,
    paddingVertical: spacing.xs,
  },
  clearButton: {
    width: layout.minTapTarget,
    height: layout.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  clearButtonPressed: {
    backgroundColor: colors.border,
  },
  clearText: {
    fontSize: 22,
    lineHeight: 24,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
