const rawApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const isApiUrlConfigured = Boolean(rawApiUrl && rawApiUrl.length > 0);

export const API_BASE_URL = (rawApiUrl || 'http://localhost:4000/api/v1').replace(/\/+$/, '');

if (__DEV__ && !isApiUrlConfigured) {
  console.warn(
    '[LocalBuka] EXPO_PUBLIC_API_URL is not set. Defaulting to http://localhost:4000/api/v1. ' +
      'On a physical phone with Expo Go, set EXPO_PUBLIC_API_URL=http://<HOST_LAN_IP>:4000/api/v1 in frontend/.env.',
  );
}
