import {
  CUISINES,
  DESCRIPTION_ONLY_KEYWORDS,
  DIETARY_OPTIONS,
  REVIEWER_PROFILES,
  SEED_RESTAURANTS,
  VALID_ASSET_KEYS,
} from '../src/db/seedData';

function computeAvgRating(ratings: number[]): number {
  if (ratings.length === 0) return 0.0;
  const sum = ratings.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

describe('FR-1: seed catalog invariants', () => {
  it('contains exactly 55 uniquely named realistic restaurants', () => {
    expect(SEED_RESTAURANTS).toHaveLength(55);
    const names = new Set(SEED_RESTAURANTS.map((rest) => rest.name.toLowerCase()));
    expect(names.size).toBe(55);
  });

  it('assigns all 7 core cuisines to at least 6 restaurants each', () => {
    expect(CUISINES).toHaveLength(7);
    const cuisineSlugs = new Set(CUISINES.map((c) => c.slug));
    const counts = new Map<string, number>();

    for (const rest of SEED_RESTAURANTS) {
      expect(rest.cuisines.length).toBeGreaterThanOrEqual(1);
      expect(rest.cuisines.length).toBeLessThanOrEqual(3);
      for (const slug of rest.cuisines) {
        expect(cuisineSlugs.has(slug)).toBe(true);
        counts.set(slug, (counts.get(slug) ?? 0) + 1);
      }
    }

    for (const cuisine of CUISINES) {
      expect(counts.get(cuisine.slug) ?? 0).toBeGreaterThanOrEqual(6);
    }
  });

  it('uses only valid dietary options and asset:// image keys (including default fallback)', () => {
    const dietarySlugs = new Set(DIETARY_OPTIONS.map((d) => d.slug));
    const validAssets = new Set(VALID_ASSET_KEYS);

    let defaultAssetCount = 0;
    for (const rest of SEED_RESTAURANTS) {
      expect(validAssets.has(rest.imageUrl)).toBe(true);
      if (rest.imageUrl === 'asset://default') {
        defaultAssetCount += 1;
      }
      for (const slug of rest.dietaryOptions) {
        expect(dietarySlugs.has(slug)).toBe(true);
      }
    }

    expect(defaultAssetCount).toBeGreaterThanOrEqual(1);
  });

  it('matches price tier and open/closed distributions', () => {
    const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let openCount = 0;

    for (const rest of SEED_RESTAURANTS) {
      tierCounts[rest.priceTier] += 1;
      if (rest.isOpenNow) openCount += 1;
    }

    expect(tierCounts).toEqual({ 1: 15, 2: 18, 3: 14, 4: 8 });
    expect(openCount).toBeGreaterThanOrEqual(39);
    expect(openCount).toBeLessThanOrEqual(43);
  });

  it('includes deliberate ties, >= 3 zero-review restaurants, and valid reviewer profiles without passwords', () => {
    const ratings45 = SEED_RESTAURANTS.filter(
      (rest) => computeAvgRating(rest.reviews.map((rv) => rv.rating)) === 4.5,
    );
    const delivery30 = SEED_RESTAURANTS.filter((rest) => rest.deliveryTimeMinutes === 30);
    const zeroReviews = SEED_RESTAURANTS.filter((rest) => rest.reviews.length === 0);

    expect(ratings45.length).toBeGreaterThanOrEqual(6);
    expect(delivery30.length).toBeGreaterThanOrEqual(6);
    expect(zeroReviews.length).toBeGreaterThanOrEqual(3);

    expect(REVIEWER_PROFILES).toHaveLength(3);
    expect(REVIEWER_PROFILES.some((p) => p.email === 'demo@localbuka.test')).toBe(true);
    for (const profile of REVIEWER_PROFILES) {
      expect('password' in profile).toBe(false);
      expect('passwordHash' in profile).toBe(false);
    }

    const reviewerKeys = new Set(REVIEWER_PROFILES.map((p) => p.key));
    for (const rest of SEED_RESTAURANTS) {
      for (const review of rest.reviews) {
        expect(reviewerKeys.has(review.reviewerKey)).toBe(true);
        expect(review.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      }
    }
  });

  it('contains unique description-only keywords absent from all names and cuisines', () => {
    const cuisineNames = CUISINES.map((c) => c.name.toLowerCase());

    for (const keyword of DESCRIPTION_ONLY_KEYWORDS) {
      const lowerKeyword = keyword.toLowerCase();
      for (const cuisineName of cuisineNames) {
        expect(cuisineName).not.toContain(lowerKeyword);
      }
      for (const rest of SEED_RESTAURANTS) {
        expect(rest.name.toLowerCase()).not.toContain(lowerKeyword);
      }
      const descMatches = SEED_RESTAURANTS.filter((rest) =>
        rest.shortDescription.toLowerCase().includes(lowerKeyword),
      );
      expect(descMatches).toHaveLength(1);
    }
  });

  it('FR-B4: populates valid deterministic Nigerian coordinates for all 55 restaurants', () => {
    for (const rest of SEED_RESTAURANTS) {
      expect(typeof rest.latitude).toBe('number');
      expect(typeof rest.longitude).toBe('number');
      expect(rest.latitude!).toBeGreaterThanOrEqual(4);
      expect(rest.latitude!).toBeLessThanOrEqual(14);
      expect(rest.longitude!).toBeGreaterThanOrEqual(2);
      expect(rest.longitude!).toBeLessThanOrEqual(15);
    }
  });
});
