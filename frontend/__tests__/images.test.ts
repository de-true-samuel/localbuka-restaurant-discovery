import { getDefaultRestaurantImage, resolveRestaurantImage } from '../src/utils/images';
import {
  formatDeliveryTime,
  formatPriceRange,
  formatPriceTier,
  formatRating,
} from '../src/utils/format';

describe('FR-12: local category image resolver and formatters', () => {
  it('resolves known asset:// keys and falls back to default for unknown or empty values', () => {
    const defaultImg = getDefaultRestaurantImage();

    expect(resolveRestaurantImage('asset://jollof')).toBeDefined();
    expect(resolveRestaurantImage('asset://suya-and-grill')).toBeDefined();
    expect(resolveRestaurantImage('asset://default')).toBe(defaultImg);
    expect(resolveRestaurantImage('asset://nonexistent')).toBe(defaultImg);
    expect(resolveRestaurantImage('')).toBe(defaultImg);
    expect(resolveRestaurantImage(null)).toBe(defaultImg);
  });

  it('formats price tiers, Naira ranges, delivery time, and zero-review New badge', () => {
    expect(formatPriceTier(1)).toBe('₦');
    expect(formatPriceTier(4)).toBe('₦₦₦₦');
    expect(formatPriceRange(2)).toBe('₦1,500–₦4,000');
    expect(formatDeliveryTime(25)).toBe('25 min');
    expect(formatRating(0.0, 0)).toBe('New');
    expect(formatRating(4.5, 2)).toBe('4.5');
  });
});
