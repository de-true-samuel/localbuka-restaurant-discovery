export type FieldErrors = Record<string, string[]>;

export interface ErrorResponseEnvelope {
  error: {
    code: string;
    message: string;
    fieldErrors?: FieldErrors;
    requestId?: string;
  };
}

export interface HealthResponse {
  status: 'ok' | 'error';
  database: 'connected' | 'disconnected';
  timestamp: string;
}

export interface PageInfo {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface RestaurantSummary {
  id: number;
  name: string;
  shortDescription: string;
  imageUrl: string;
  cuisines: string[];
  priceTier: 1 | 2 | 3 | 4;
  rating: number;
  reviewCount: number;
  deliveryTimeMinutes: number;
  dietaryOptions: string[];
  isOpenNow: boolean;
  neighborhood: string;
  city: string;
  distanceKm?: number | null;
}

export interface RestaurantDetail extends RestaurantSummary {
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}

export interface ReviewAuthor {
  id: number;
  displayName: string;
}

export interface Review {
  id: number;
  restaurantId: number;
  rating: number;
  comment: string;
  author: ReviewAuthor;
  createdAt: string;
}

export interface User {
  id: number;
  displayName: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface FilterOption {
  slug: string;
  name: string;
}

export interface PriceTierOption {
  tier: 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
}

export interface FilterOptionsResponse {
  cuisines: FilterOption[];
  dietaryOptions: FilterOption[];
  priceTiers: PriceTierOption[];
}
