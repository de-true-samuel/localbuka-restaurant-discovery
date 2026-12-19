import { useCallback, useState } from 'react';
import * as Location from 'expo-location';

export interface UserCoordinates {
  lat: number;
  lng: number;
}

export function useUserLocation() {
  const [coords, setCoords] = useState<UserCoordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const requestLocation = useCallback(async (): Promise<UserCoordinates | null> => {
    setIsLocating(true);
    setLocationError(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationError(
          'Location permission denied. You can still sort by Top Rated, Fastest, or Lowest Price.',
        );
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next: UserCoordinates = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      setCoords(next);
      return next;
    } catch {
      setLocationError(
        'Could not determine your location. You can still sort by Top Rated, Fastest, or Lowest Price.',
      );
      return null;
    } finally {
      setIsLocating(false);
    }
  }, []);

  const clearLocationError = useCallback(() => {
    setLocationError(null);
  }, []);

  return {
    coords,
    isLocating,
    locationError,
    requestLocation,
    clearLocationError,
  };
}
