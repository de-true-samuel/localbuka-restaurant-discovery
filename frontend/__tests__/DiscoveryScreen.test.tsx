import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { DiscoveryScreen } from '../src/screens/DiscoveryScreen';
import { AppApiError } from '../src/services/apiClient';
import { readDiscoveryCache, saveDiscoveryCache } from '../src/services/discoveryCache';
import * as restaurantsApi from '../src/services/restaurantsApi';
import type { RestaurantSummary } from '../src/types/api';

jest.mock('../src/services/restaurantsApi');

const mockedApi = restaurantsApi as jest.Mocked<typeof restaurantsApi>;

const sampleRestaurant: RestaurantSummary = {
  id: 1,
  name: 'Buka Express Yaba',
  shortDescription: 'Smoky firewood jollof rice and peppered turkey.',
  imageUrl: 'asset://unknown-key-fallback',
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

describe('FR-12: DiscoveryScreen states', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedApi.fetchFilterOptions.mockResolvedValue({
      cuisines: [{ slug: 'jollof', name: 'Jollof' }],
      dietaryOptions: [{ slug: 'halal', name: 'Halal' }],
      priceTiers: [
        { tier: 1, label: '₦500–₦1,500', shortLabel: '₦' },
        { tier: 2, label: '₦1,500–₦4,000', shortLabel: '₦₦' },
        { tier: 3, label: '₦4,000–₦8,000', shortLabel: '₦₦₦' },
        { tier: 4, label: '₦8,000+', shortLabel: '₦₦₦₦' },
      ],
    });
  });

  it('renders LoadingView while initial request is pending', async () => {
    let resolveFetch: (val: restaurantsApi.RestaurantsListResponse) => void = () => undefined;
    mockedApi.fetchRestaurants.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const view = await render(<DiscoveryScreen />);

    expect(screen.getByText('Loading restaurants...')).toBeTruthy();

    resolveFetch({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });
    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });
    await view.unmount();
  });

  it('renders EmptyView and re-fetches when tapping Clear All Filters', async () => {
    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });
    mockedApi.fetchRestaurants.mockResolvedValue({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen />);

    await waitFor(() => {
      expect(screen.getByText('No restaurants match your filters')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByLabelText('Search restaurants, cuisines, or dishes'),
      'zzz',
    );
    await fireEvent.press(screen.getByLabelText('Clear All Filters'));

    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });
    await view.unmount();
  });

  it('renders ErrorView on unreachable API and retries cleanly on Retry tap', async () => {
    mockedApi.fetchRestaurants.mockRejectedValueOnce(
      new AppApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Could not reach the LocalBuka server. Check your connection and try again.',
        isNetworkError: true,
      }),
    );
    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen />);

    await waitFor(() => {
      expect(
        screen.getByText('Could not reach the LocalBuka server. Check your connection and try again.'),
      ).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Retry'));

    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });
    expect(mockedApi.fetchRestaurants).toHaveBeenCalledTimes(2);
    await view.unmount();
  });

  it('shows a visible error banner with Retry when refresh/search fails with items already loaded', async () => {
    const refreshedRestaurant: RestaurantSummary = {
      ...sampleRestaurant,
      id: 2,
      name: 'Suya Palace VI',
    };

    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });
    mockedApi.fetchRestaurants.mockRejectedValueOnce(
      new AppApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Could not reach the LocalBuka server. Check your connection and try again.',
        isNetworkError: true,
      }),
    );
    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [refreshedRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen />);

    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });

    // Trigger a search request that fails while items.length > 0
    await fireEvent.changeText(
      screen.getByLabelText('Search restaurants, cuisines, or dishes'),
      'suya',
    );

    await waitFor(() => {
      expect(
        screen.getByText('Could not reach the LocalBuka server. Check your connection and try again.'),
      ).toBeTruthy();
      expect(screen.getByLabelText('Retry')).toBeTruthy();
    });

    // Existing loaded items stay visible alongside the inline error banner
    expect(screen.getByText('Buka Express Yaba')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Retry'));

    await waitFor(() => {
      expect(screen.getByText('Suya Palace VI')).toBeTruthy();
      expect(
        screen.queryByText('Could not reach the LocalBuka server. Check your connection and try again.'),
      ).toBeNull();
    });
    await view.unmount();
  });

  it('FR-B2: exposes accessible header, card labels, sort states, and polite error live regions', async () => {
    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen onPressRestaurant={jest.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });

    expect(screen.getByRole('header', { name: 'LocalBuka' })).toBeTruthy();

    const topRatedSort = screen.getByLabelText('Sort by Top Rated');
    expect(topRatedSort.props.accessibilityState?.selected).toBe(true);
    expect(topRatedSort.props.accessibilityHint).toBe('Sorts restaurants by Top Rated');

    const card = screen.getByRole('button', {
      name: /Buka Express Yaba, Open, Nigerian • Jollof, 4\.5, ₦₦, 25 min, Yaba, Lagos/,
    });
    expect(card.props.accessibilityHint).toBe('Opens restaurant details and reviews');
    expect(card.props.accessibilityState?.disabled).toBe(false);

    // Trigger inline refresh error banner and confirm polite live region
    mockedApi.fetchRestaurants.mockRejectedValueOnce(
      new AppApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Offline test error',
        isNetworkError: true,
      }),
    );
    await fireEvent.changeText(
      screen.getByLabelText('Search restaurants, cuisines, or dishes'),
      'test',
    );
    await waitFor(() => {
      const alertBanner = screen.getByRole('alert');
      expect(alertBanner.props.accessibilityLiveRegion).toBe('polite');
    });
    await view.unmount();
  });
});

describe('FR-B3: offline discovery cache on DiscoveryScreen', () => {
  beforeEach(async () => {
    mockedApi.fetchRestaurants.mockReset();
    mockedApi.fetchFilterOptions.mockReset();
    await AsyncStorage.clear();
    mockedApi.fetchFilterOptions.mockResolvedValue({
      cuisines: [{ slug: 'jollof', name: 'Jollof' }],
      dietaryOptions: [{ slug: 'halal', name: 'Halal' }],
      priceTiers: [{ tier: 1, label: '₦500–₦1,500', shortLabel: '₦' }],
    });
  });

  it('shows cached cards with offline banner and recovers on Retry when initial fetch fails with network error', async () => {
    const cachedRestaurant: RestaurantSummary = {
      ...sampleRestaurant,
      id: 99,
      name: 'Cached Suya Corner',
    };
    const liveRestaurant: RestaurantSummary = {
      ...sampleRestaurant,
      id: 100,
      name: 'Live Jollof Spot',
    };
    await saveDiscoveryCache([cachedRestaurant], new Date(Date.now() - 5 * 60 * 1000).toISOString());

    mockedApi.fetchRestaurants.mockRejectedValueOnce(
      new AppApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Could not reach the LocalBuka server.',
        isNetworkError: true,
      }),
    );
    mockedApi.fetchRestaurants.mockResolvedValueOnce({
      data: [liveRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen />);

    await waitFor(() => {
      expect(screen.getByText('Cached Suya Corner')).toBeTruthy();
      expect(screen.getByText(/Showing cached results \(offline\)/)).toBeTruthy();
    });

    const offlineAlert = screen.getByText(/Showing cached results \(offline\)/);
    expect(offlineAlert.props.accessibilityRole).toBe('alert');
    expect(offlineAlert.props.accessibilityLiveRegion).toBe('polite');

    await fireEvent.press(screen.getByLabelText('Retry'));

    await waitFor(() => {
      expect(screen.getByText('Live Jollof Spot')).toBeTruthy();
      expect(screen.queryByText(/Showing cached results \(offline\)/)).toBeNull();
    });
    await view.unmount();
  });

  it('does not overwrite default page-1 cache when a search query returns results', async () => {
    const defaultSpot: RestaurantSummary = { ...sampleRestaurant, id: 1, name: 'Default Spot' };
    const searchSpot: RestaurantSummary = { ...sampleRestaurant, id: 2, name: 'Filtered Suya' };

    mockedApi.fetchRestaurants
      .mockResolvedValueOnce({
        data: [defaultSpot],
        pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
      })
      .mockResolvedValueOnce({
        data: [searchSpot],
        pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
      });

    const view = await render(<DiscoveryScreen />);
    await waitFor(() => {
      expect(screen.getByText('Default Spot')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByLabelText('Search restaurants, cuisines, or dishes'),
      'suya',
    );
    await waitFor(() => {
      expect(screen.getByText('Filtered Suya')).toBeTruthy();
    });

    const cached = await readDiscoveryCache();
    expect(cached?.items.map((item) => item.name)).toEqual(['Default Spot']);
    await view.unmount();
  });

  it('shows ErrorView instead of cached data for non-network server errors', async () => {
    await saveDiscoveryCache([sampleRestaurant]);

    mockedApi.fetchRestaurants.mockRejectedValueOnce(
      new AppApiError({
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'Server error occurred.',
        isNetworkError: false,
      }),
    );

    const view = await render(<DiscoveryScreen />);

    await waitFor(() => {
      expect(screen.getByText('Server error occurred.')).toBeTruthy();
      expect(screen.queryByText(/Showing cached results \(offline\)/)).toBeNull();
    });
    await view.unmount();
  });
});

describe('FR-B4: Nearest distance sort & denied-location fallback', () => {
  const mockedLocation = Location as jest.Mocked<typeof Location>;

  beforeEach(() => {
    mockedApi.fetchRestaurants.mockReset();
    mockedApi.fetchFilterOptions.mockReset();
    mockedLocation.requestForegroundPermissionsAsync.mockReset();
    mockedLocation.getCurrentPositionAsync.mockReset();
    mockedApi.fetchFilterOptions.mockResolvedValue({
      cuisines: [{ slug: 'jollof', name: 'Jollof' }],
      dietaryOptions: [{ slug: 'halal', name: 'Halal' }],
      priceTiers: [{ tier: 1, label: '₦500–₦1,500', shortLabel: '₦' }],
    });
  });

  it('degrades gracefully when location permission is denied and keeps other sorts working', async () => {
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValueOnce({
      status: 'denied',
    } as Location.LocationPermissionResponse);
    mockedApi.fetchRestaurants.mockResolvedValue({
      data: [sampleRestaurant],
      pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
    });

    const view = await render(<DiscoveryScreen />);
    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Sort by Nearest'));

    await waitFor(() => {
      expect(screen.getByText(/Location permission denied/i)).toBeTruthy();
    });

    // Top Rated remains selected and other sorts stay usable
    expect(screen.getByLabelText('Sort by Top Rated').props.accessibilityState?.selected).toBe(true);
    await fireEvent.press(screen.getByLabelText('Sort by Fastest'));
    await waitFor(() => {
      expect(screen.queryByText(/Location permission denied/i)).toBeNull();
      expect(screen.getByLabelText('Sort by Fastest').props.accessibilityState?.selected).toBe(true);
    });
    await view.unmount();
  });

  it('requests location when tapping Nearest and renders distanceKm when returned', async () => {
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValueOnce({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    mockedLocation.getCurrentPositionAsync.mockResolvedValueOnce({
      coords: { latitude: 6.4474, longitude: 3.4723 },
    } as Location.LocationObject);

    mockedApi.fetchRestaurants
      .mockResolvedValueOnce({
        data: [sampleRestaurant],
        pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
      })
      .mockResolvedValueOnce({
        data: [{ ...sampleRestaurant, id: 7, name: 'Lekki Grill Hub', distanceKm: 2.4 }],
        pageInfo: { nextCursor: null, hasMore: false, limit: 12 },
      });

    const view = await render(<DiscoveryScreen />);
    await waitFor(() => {
      expect(screen.getByText('Buka Express Yaba')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Sort by Nearest'));

    await waitFor(() => {
      expect(screen.getByText('Lekki Grill Hub')).toBeTruthy();
      expect(screen.getByText(/2\.4 km/)).toBeTruthy();
    });
    expect(mockedApi.fetchRestaurants).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sort: 'distance',
        lat: 6.4474,
        lng: 3.4723,
      }),
      expect.anything(),
    );
    await view.unmount();
  });
});
