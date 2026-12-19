const PRICE_TIER_SYMBOLS: Record<1 | 2 | 3 | 4, string> = {
  1: '₦',
  2: '₦₦',
  3: '₦₦₦',
  4: '₦₦₦₦',
};

const PRICE_TIER_RANGES: Record<1 | 2 | 3 | 4, string> = {
  1: '₦500–₦1,500',
  2: '₦1,500–₦4,000',
  3: '₦4,000–₦8,000',
  4: '₦8,000+',
};

export function formatPriceTier(tier: 1 | 2 | 3 | 4): string {
  return PRICE_TIER_SYMBOLS[tier];
}

export function formatPriceRange(tier: 1 | 2 | 3 | 4): string {
  return PRICE_TIER_RANGES[tier];
}

export function formatDeliveryTime(minutes: number): string {
  return `${minutes} min`;
}

export function formatRating(rating: number, reviewCount: number): string {
  if (reviewCount <= 0) {
    return 'New';
  }
  return rating.toFixed(1);
}
