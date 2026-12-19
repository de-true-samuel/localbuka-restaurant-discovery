import * as Location from 'expo-location';
import { act, renderHook } from '@testing-library/react-native';
import { useUserLocation } from '../src/hooks/useUserLocation';

const mockedLocation = Location as jest.Mocked<typeof Location>;

describe('FR-B4: useUserLocation', () => {
  beforeEach(() => {
    mockedLocation.requestForegroundPermissionsAsync.mockReset();
    mockedLocation.getCurrentPositionAsync.mockReset();
  });

  it('returns coordinates when foreground location permission is granted', async () => {
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValueOnce({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    mockedLocation.getCurrentPositionAsync.mockResolvedValueOnce({
      coords: { latitude: 6.4474, longitude: 3.4723 },
    } as Location.LocationObject);

    const { result } = await renderHook(() => useUserLocation());

    let coords: { lat: number; lng: number } | null = null;
    await act(async () => {
      coords = await result.current.requestLocation();
    });

    expect(coords).toEqual({ lat: 6.4474, lng: 3.4723 });
    expect(result.current.coords).toEqual({ lat: 6.4474, lng: 3.4723 });
    expect(result.current.locationError).toBeNull();
  });

  it('sets a clear non-blocking message when permission is denied', async () => {
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValueOnce({
      status: 'denied',
    } as Location.LocationPermissionResponse);

    const { result } = await renderHook(() => useUserLocation());

    let coords: { lat: number; lng: number } | null = null;
    await act(async () => {
      coords = await result.current.requestLocation();
    });

    expect(coords).toBeNull();
    expect(result.current.locationError).toMatch(/permission denied/i);
    expect(mockedLocation.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('handles location lookup errors gracefully without throwing', async () => {
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValueOnce({
      status: 'granted',
    } as Location.LocationPermissionResponse);
    mockedLocation.getCurrentPositionAsync.mockRejectedValueOnce(new Error('GPS unavailable'));

    const { result } = await renderHook(() => useUserLocation());

    let coords: { lat: number; lng: number } | null = null;
    await act(async () => {
      coords = await result.current.requestLocation();
    });

    expect(coords).toBeNull();
    expect(result.current.locationError).toMatch(/could not determine your location/i);
  });
});
