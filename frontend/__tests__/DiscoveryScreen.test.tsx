import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { DiscoveryScreen } from '../src/screens/DiscoveryScreen';
import { AppApiError } from '../src/services/apiClient';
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
