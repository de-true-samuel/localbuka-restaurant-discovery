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

export function formatDistanceKm(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function formatRating(rating: number, reviewCount: number): string {
  if (reviewCount <= 0) {
    return 'New';
  }
  return rating.toFixed(1);
}

export function formatRelativeDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  const timeMs = date.getTime();
  if (Number.isNaN(timeMs)) {
    return '';
  }
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timeMs) / 1000));
  if (diffSeconds < 60) {
    return 'Just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
