import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearDiscoveryCache,
  DISCOVERY_CACHE_KEY,
  readDiscoveryCache,
  saveDiscoveryCache,
} from '../src/services/discoveryCache';
import type { RestaurantSummary } from '../src/types/api';

const sampleItem: RestaurantSummary = {
  id: 1,
  name: 'Buka Express Yaba',
  shortDescription: 'Smoky firewood jollof rice and peppered turkey.',
  imageUrl: 'asset://jollof',
  cuisines: ['Nigerian', 'Jollof'],
  priceTier: 2,
  rating: 4.5,
  reviewCount: 4,
  deliveryTimeMinutes: 25,
  dietaryOptions: ['Halal'],
  isOpenNow: true,
  neighborhood: 'Yaba',
  city: 'Lagos',
};

describe('FR-B3: discoveryCache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns null when no cached snapshot exists', async () => {
    await expect(readDiscoveryCache()).resolves.toBeNull();
  });

  it('persists and reads back items with an ISO savedAt timestamp', async () => {
    const savedAt = '2026-12-19T18:00:00.000Z';
    await saveDiscoveryCache([sampleItem], savedAt);

    const cached = await readDiscoveryCache();
    expect(cached).toEqual({ items: [sampleItem], savedAt });
  });

  it('returns null safely when cached JSON is corrupt', async () => {
    await AsyncStorage.setItem(DISCOVERY_CACHE_KEY, '{not-valid-json');
    await expect(readDiscoveryCache()).resolves.toBeNull();
  });

  it('returns null safely when cached payload fails shape validation', async () => {
    await AsyncStorage.setItem(
      DISCOVERY_CACHE_KEY,
      JSON.stringify({ items: [{ id: 'wrong' }], savedAt: 'not-a-date' }),
    );
    await expect(readDiscoveryCache()).resolves.toBeNull();

    await AsyncStorage.setItem(
      DISCOVERY_CACHE_KEY,
      JSON.stringify({ items: 'not-an-array', savedAt: '2026-12-19T18:00:00.000Z' }),
    );
    await expect(readDiscoveryCache()).resolves.toBeNull();
  });

  it('clears cached snapshot cleanly', async () => {
    await saveDiscoveryCache([sampleItem]);
    await clearDiscoveryCache();
    await expect(readDiscoveryCache()).resolves.toBeNull();
  });
});
