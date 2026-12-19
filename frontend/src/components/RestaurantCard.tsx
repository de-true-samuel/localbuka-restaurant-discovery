import { memo, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme/tokens';
import type { RestaurantSummary } from '../types/api';
import {
  formatDeliveryTime,
  formatDistanceKm,
  formatPriceTier,
  formatRating,
} from '../utils/format';
import { getDefaultRestaurantImage, resolveRestaurantImage } from '../utils/images';

interface RestaurantCardProps {
  restaurant: RestaurantSummary;
  onPress?: (restaurant: RestaurantSummary) => void;
}

function RestaurantCardComponent({ restaurant, onPress }: RestaurantCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [restaurant.imageUrl]);

  const source = imageFailed
    ? getDefaultRestaurantImage()
    : resolveRestaurantImage(restaurant.imageUrl);

  const ratingLabel = formatRating(restaurant.rating, restaurant.reviewCount);
  const priceLabel = formatPriceTier(restaurant.priceTier);
  const deliveryLabel = formatDeliveryTime(restaurant.deliveryTimeMinutes);
  const distanceLabel =
    typeof restaurant.distanceKm === 'number' ? formatDistanceKm(restaurant.distanceKm) : null;
  const statusLabel = restaurant.isOpenNow ? 'Open' : 'Closed';
  const cuisinesLine = restaurant.cuisines.join(' • ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${restaurant.name}, ${statusLabel}, ${cuisinesLine}, ${ratingLabel}, ${priceLabel}, ${deliveryLabel}, ${restaurant.neighborhood}, ${restaurant.city}${distanceLabel ? `, ${distanceLabel}` : ''}`}
      accessibilityHint={onPress ? 'Opens restaurant details and reviews' : undefined}
      accessibilityState={{ disabled: !onPress }}
      onPress={onPress ? () => onPress(restaurant) : undefined}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && onPress && styles.cardPressed]}
    >
      <Image
        source={source}
        onError={() => setImageFailed(true)}
        resizeMode="cover"
        style={styles.image}
        accessible={false}
        importantForAccessibility="no"
      />

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={2}>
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
              {statusLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.cuisines} numberOfLines={2}>
          {cuisinesLine}
        </Text>

        <Text style={styles.metaLine} numberOfLines={2}>
          <Text style={styles.ratingHighlight}>
            {restaurant.reviewCount > 0 ? `★ ${ratingLabel} (${restaurant.reviewCount})` : '★ New'}
          </Text>
          {`  •  ${priceLabel}  •  ${deliveryLabel}`}
        </Text>

        <Text style={styles.location} numberOfLines={2}>
          {restaurant.neighborhood}, {restaurant.city}
          {distanceLabel ? `  •  ${distanceLabel}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

export const RestaurantCard = memo(RestaurantCardComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    minHeight: 112,
  },
  cardPressed: {
    opacity: 0.92,
  },
  image: {
    width: 112,
    height: '100%',
    minHeight: 112,
    backgroundColor: colors.primarySoft,
  },
  content: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 24,
  },
  name: {
    ...typography.heading,
    color: colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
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
  cuisines: {
    ...typography.caption,
    color: colors.textMuted,
  },
  metaLine: {
    ...typography.caption,
    color: colors.text,
  },
  ratingHighlight: {
    color: colors.warning,
    fontWeight: '700',
  },
  location: {
    ...typography.caption,
    color: colors.textSubtle,
    minHeight: 18,
  },
});
