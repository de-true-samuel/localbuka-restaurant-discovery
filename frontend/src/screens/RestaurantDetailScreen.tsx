import { useEffect, useState, type ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ReviewList } from '../components/ReviewList';
import { ErrorView, LoadingView } from '../components/StateViews';
import { useRestaurantDetail } from '../hooks/useRestaurantDetail';
import { colors, radii, spacing, typography } from '../theme/tokens';
import type { RestaurantDetail, Review } from '../types/api';
import {
  formatDeliveryTime,
  formatDistanceKm,
  formatPriceRange,
  formatPriceTier,
  formatRating,
} from '../utils/format';
import { getDefaultRestaurantImage, resolveRestaurantImage } from '../utils/images';

interface RestaurantDetailScreenProps {
  restaurantId: number;
  distanceKm?: number | null;
  renderReviewForm?: (context: {
    restaurant: RestaurantDetail;
    onReviewCreated: (
      review: Review,
      summary: { id: number; rating: number; reviewCount: number },
    ) => void;
  }) => ReactNode;
  onSummaryUpdated?: (summary: { id: number; rating: number; reviewCount: number }) => void;
}

export function RestaurantDetailScreen({
  restaurantId,
  distanceKm = null,
  renderReviewForm,
  onSummaryUpdated,
}: RestaurantDetailScreenProps) {
  const {
    restaurant,
    isLoadingDetail,
    detailError,
    retryDetail,
    reviews,
    isLoadingReviews,
    reviewsError,
    retryReviews,
    applyCreatedReview,
  } = useRestaurantDetail(restaurantId);

  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [restaurant?.imageUrl]);

  if (isLoadingDetail) {
    return <LoadingView message="Loading restaurant details..." />;
  }

  if (detailError || !restaurant) {
    return (
      <ErrorView
        title="Could not load restaurant"
        message={detailError ?? 'Restaurant not found.'}
        onAction={retryDetail}
      />
    );
  }

  const imageSource = imageFailed
    ? getDefaultRestaurantImage()
    : resolveRestaurantImage(restaurant.imageUrl);
  const ratingLabel = formatRating(restaurant.rating, restaurant.reviewCount);
  const reviewCountLabel =
    restaurant.reviewCount === 1 ? '1 review' : `${restaurant.reviewCount} reviews`;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={imageSource}
          onError={() => setImageFailed(true)}
          resizeMode="cover"
          style={styles.heroImage}
          accessibilityLabel={`${restaurant.name} hero photo`}
        />

        <View style={styles.section}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">
              {restaurant.name}
            </Text>
            <View
              style={[
                styles.statusBadge,
                restaurant.isOpenNow ? styles.statusOpen : styles.statusClosed,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  restaurant.isOpenNow ? styles.statusOpenText : styles.statusClosedText,
                ]}
              >
                {restaurant.isOpenNow ? 'Open' : 'Closed'}
              </Text>
            </View>
          </View>

          <Text style={styles.metaText}>
            <Text style={styles.ratingText}>
              {restaurant.reviewCount > 0 ? `★ ${ratingLabel} (${reviewCountLabel})` : '★ New'}
            </Text>
            {`  •  ${formatPriceTier(restaurant.priceTier)} (${formatPriceRange(restaurant.priceTier)})`}
          </Text>

          <Text style={styles.locationText}>
            {restaurant.neighborhood}, {restaurant.city}  •  {formatDeliveryTime(restaurant.deliveryTimeMinutes)} delivery
            {typeof distanceKm === 'number' ? `  •  ${formatDistanceKm(distanceKm)} away` : ''}
          </Text>

          <Text style={styles.description}>{restaurant.shortDescription}</Text>

          <View style={styles.tagWrap}>
            {restaurant.cuisines.map((cuisine) => (
              <View key={`c:${cuisine}`} style={styles.cuisineTag}>
                <Text style={styles.cuisineTagText}>{cuisine}</Text>
              </View>
            ))}
            {restaurant.dietaryOptions.map((option) => (
              <View key={`d:${option}`} style={styles.dietaryTag}>
                <Text style={styles.dietaryTagText}>{option}</Text>
              </View>
            ))}
          </View>
        </View>

        {renderReviewForm ? (
          <View style={styles.dividerSection}>
            {renderReviewForm({
              restaurant,
              onReviewCreated: (review, summary) => {
                applyCreatedReview(review, summary);
                onSummaryUpdated?.(summary);
              },
            })}
          </View>
        ) : null}

        <View style={styles.dividerSection}>
          <Text style={styles.sectionHeading} accessibilityRole="header">
            Reviews ({restaurant.reviewCount})
          </Text>
          <ReviewList
            reviews={reviews}
            isLoading={isLoadingReviews}
            error={reviewsError}
            onRetry={retryReviews}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingBottom: spacing.xxl,
  },
  heroImage: {
    width: '100%',
    height: 220,
    backgroundColor: colors.primarySoft,
  },
  section: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  statusOpen: {
    backgroundColor: colors.successSoft,
  },
  statusClosed: {
    backgroundColor: colors.dangerSoft,
  },
  statusText: {
    ...typography.badge,
  },
  statusOpenText: {
    color: colors.success,
  },
  statusClosedText: {
    color: colors.danger,
  },
  metaText: {
    ...typography.body,
    color: colors.text,
  },
  ratingText: {
    color: colors.warning,
    fontWeight: '700',
  },
  locationText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  description: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.xs,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  cuisineTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  cuisineTagText: {
    ...typography.badge,
    color: colors.primary,
  },
  dietaryTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dietaryTagText: {
    ...typography.badge,
    color: colors.textMuted,
  },
  dividerSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  sectionHeading: {
    ...typography.heading,
    color: colors.text,
  },
});
