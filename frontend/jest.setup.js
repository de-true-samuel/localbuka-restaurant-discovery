const mockMemoryStore = new Map();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (key) => (mockMemoryStore.has(key) ? mockMemoryStore.get(key) : null),
    setItem: async (key, value) => {
      mockMemoryStore.set(key, String(value));
    },
    removeItem: async (key) => {
      mockMemoryStore.delete(key);
    },
    clear: async () => {
      mockMemoryStore.clear();
    },
    getAllKeys: async () => Array.from(mockMemoryStore.keys()),
  },
}));

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'denied' })),
  getCurrentPositionAsync: jest.fn(),
}));

beforeEach(() => {
  mockMemoryStore.clear();
});
