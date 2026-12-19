import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'localbuka_auth_token';

function getWebStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export const tokenStorage = {
  async getToken(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return getWebStorage()?.getItem(TOKEN_STORAGE_KEY) ?? null;
    }
    return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  },

  async setToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      getWebStorage()?.setItem(TOKEN_STORAGE_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
  },

  async clearToken(): Promise<void> {
    if (Platform.OS === 'web') {
      getWebStorage()?.removeItem(TOKEN_STORAGE_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  },
};
