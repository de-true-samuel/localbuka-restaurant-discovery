import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { Review } from '../types/api';
import { formatRelativeDate } from '../utils/format';

interface ReviewListProps {
  reviews: Review[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function renderStars(rating: number): string {
  return `${'★'.repeat(rating)}${'☆'.repeat(Math.max(0, 5 - rating))}`;
}

export function ReviewList({ reviews, isLoading, error, onRetry }: ReviewListProps) {
  if (isLoading) {
    return (
      <View
        style={styles.stateBox}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading reviews"
        accessibilityState={{ busy: true }}
      >
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.stateText}>Loading reviews...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateBox}>
        <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading reviews"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (reviews.length === 0) {
    return (
      <View style={styles.stateBox} accessibilityLiveRegion="polite">
        <Text style={styles.emptyTitle}>No reviews yet</Text>
        <Text style={styles.stateText}>Be the first to share your experience!</Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {reviews.map((review) => (
        <View key={review.id} style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.author}>{review.author.displayName}</Text>
            <Text style={styles.date}>{formatRelativeDate(review.createdAt)}</Text>
          </View>
          <Text style={styles.stars} accessibilityLabel={`${review.rating} out of 5 stars`}>
            {renderStars(review.rating)}
          </Text>
          <Text style={styles.comment}>{review.comment}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  author: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  date: {
    ...typography.caption,
    color: colors.textSubtle,
  },
  stars: {
    fontSize: 15,
    color: colors.star,
    letterSpacing: 1,
  },
  comment: {
    ...typography.body,
    color: colors.text,
  },
  stateBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.heading,
    color: colors.text,
  },
  stateText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  errorText: {
    ...typography.body,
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
    marginTop: spacing.xs,
  },
  retryText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
