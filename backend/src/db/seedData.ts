export type CuisineSlug =
  | 'nigerian'
  | 'suya-and-grill'
  | 'swallow'
  | 'pepper-soup'
  | 'jollof'
  | 'continental'
  | 'desserts';

export type DietarySlug =
  | 'halal'
  | 'vegetarian'
  | 'vegan'
  | 'gluten-free'
  | 'spicy'
  | 'dairy-free';

export type AssetImageKey = `asset://${CuisineSlug | 'default'}`;

export type ReviewerKey = 'demo' | 'chidi' | 'zainab';

export interface SeedCuisine {
  slug: CuisineSlug;
  name: string;
}

export interface SeedDietaryOption {
  slug: DietarySlug;
  name: string;
}

export interface SeedReviewerProfile {
  key: ReviewerKey;
  displayName: string;
  email: string;
}

export interface SeedReview {
  reviewerKey: ReviewerKey;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

export interface SeedRestaurant {
  name: string;
  shortDescription: string;
  imageUrl: AssetImageKey;
  cuisines: CuisineSlug[];
  dietaryOptions: DietarySlug[];
  priceTier: 1 | 2 | 3 | 4;
  deliveryTimeMinutes: number;
  isOpenNow: boolean;
  neighborhood: string;
  city: 'Lagos' | 'Abuja' | 'Ibadan' | 'Port Harcourt';
  latitude: number | null;
  longitude: number | null;
  reviews: SeedReview[];
}

export const CUISINES: readonly SeedCuisine[] = [
  { slug: 'nigerian', name: 'Nigerian' },
  { slug: 'suya-and-grill', name: 'Suya and Grill' },
  { slug: 'swallow', name: 'Swallow' },
  { slug: 'pepper-soup', name: 'Pepper Soup' },
  { slug: 'jollof', name: 'Jollof' },
  { slug: 'continental', name: 'Continental' },
  { slug: 'desserts', name: 'Desserts' },
] as const;

export const DIETARY_OPTIONS: readonly SeedDietaryOption[] = [
  { slug: 'halal', name: 'Halal' },
  { slug: 'vegetarian', name: 'Vegetarian' },
  { slug: 'vegan', name: 'Vegan' },
  { slug: 'gluten-free', name: 'Gluten-Free' },
  { slug: 'spicy', name: 'Spicy' },
  { slug: 'dairy-free', name: 'Dairy-Free' },
] as const;

// Passwords are never stored in seed fixtures; T-05b reads DEMO_USER_PASSWORD from backend/.env.
export const REVIEWER_PROFILES: readonly SeedReviewerProfile[] = [
  { key: 'demo', displayName: 'Amina Bello', email: 'demo@localbuka.test' },
  { key: 'chidi', displayName: 'Chidi Okafor', email: 'chidi.reviewer@localbuka.test' },
  { key: 'zainab', displayName: 'Zainab Musa', email: 'zainab.reviewer@localbuka.test' },
] as const;

// Unique phrases guaranteed to appear ONLY in shortDescription (never in name or cuisine name).
export const DESCRIPTION_ONLY_KEYWORDS = [
  'smoky firewood',
  'palm wine',
  'claypot',
  'charcoal-roasted',
] as const;

export const VALID_ASSET_KEYS: readonly AssetImageKey[] = [
  'asset://nigerian',
  'asset://suya-and-grill',
  'asset://swallow',
  'asset://pepper-soup',
  'asset://jollof',
  'asset://continental',
  'asset://desserts',
  'asset://default',
] as const;

function makeReview(
  reviewerKey: ReviewerKey,
  rating: 1 | 2 | 3 | 4 | 5,
  comment: string,
  dayOffset: number,
  hour = 18,
): SeedReview {
  const baseMs = Date.UTC(2026, 11, 18, hour, 0, 0);
  const ts = new Date(baseMs - dayOffset * 24 * 60 * 60 * 1000).toISOString();
  return { reviewerKey, rating, comment, createdAt: ts };
}

const NEIGHBORHOOD_CENTERS: Readonly<Record<string, { lat: number; lng: number }>> = {
  'Lekki Phase 1': { lat: 6.4474, lng: 3.4723 },
  'Victoria Island': { lat: 6.4281, lng: 3.4219 },
  Ikoyi: { lat: 6.4549, lng: 3.4246 },
  Yaba: { lat: 6.5095, lng: 3.3711 },
  Surulere: { lat: 6.4969, lng: 3.3566 },
  'Ikeja GRA': { lat: 6.5818, lng: 3.3565 },
  Gbagada: { lat: 6.5546, lng: 3.3867 },
  'Wuse II': { lat: 9.0765, lng: 7.4754 },
  Gwarinpa: { lat: 9.1103, lng: 7.4024 },
  Maitama: { lat: 9.0882, lng: 7.4934 },
  Bodija: { lat: 7.4209, lng: 3.9056 },
  'GRA Phase 2': { lat: 4.8242, lng: 7.0018 },
};

function r(
  spec: Omit<SeedRestaurant, 'latitude' | 'longitude' | 'reviews'> & {
    lat?: number | null;
    lng?: number | null;
    reviews: Array<[ReviewerKey, 1 | 2 | 3 | 4 | 5, string]>;
  },
  idx: number,
): SeedRestaurant {
  const center = NEIGHBORHOOD_CENTERS[spec.neighborhood];
  const latOffset = (((idx * 7) % 13) - 6) * 0.0022;
  const lngOffset = (((idx * 11) % 13) - 6) * 0.0022;
  const defaultLat = center ? Number((center.lat + latOffset).toFixed(4)) : null;
  const defaultLng = center ? Number((center.lng + lngOffset).toFixed(4)) : null;

  return {
    name: spec.name,
    shortDescription: spec.shortDescription,
    imageUrl: spec.imageUrl,
    cuisines: spec.cuisines,
    dietaryOptions: spec.dietaryOptions,
    priceTier: spec.priceTier,
    deliveryTimeMinutes: spec.deliveryTimeMinutes,
    isOpenNow: spec.isOpenNow,
    neighborhood: spec.neighborhood,
    city: spec.city,
    latitude: spec.lat ?? defaultLat,
    longitude: spec.lng ?? defaultLng,
    reviews: spec.reviews.map(([reviewerKey, rating, comment], rIdx) =>
      makeReview(reviewerKey, rating, comment, idx + rIdx, 12 + (rIdx % 9)),
    ),
  };
}

export const SEED_RESTAURANTS: readonly SeedRestaurant[] = [
  // --- TIER 1: Budget (₦500–₦1,500) — 15 restaurants ---
  r(
    {
      name: 'Buka Express Yaba',
      shortDescription: 'Hearty smoky firewood rice plates, peppered turkey, and rich egusi served fast.',
      imageUrl: 'asset://jollof',
      cuisines: ['nigerian', 'jollof', 'swallow'],
      dietaryOptions: ['halal', 'spicy'],
      priceTier: 1,
      deliveryTimeMinutes: 25,
      isOpenNow: true,
      neighborhood: 'Yaba',
      city: 'Lagos',
      lat: 6.5095,
      lng: 3.3711,
      reviews: [
        ['chidi', 5, 'Generous portions and delivered piping hot in Yaba.'],
        ['zainab', 4, 'Balanced spice level and tender turkey every time.'],
      ], // avg 4.5 (tie group)
    },
    0,
  ),
  r(
    {
      name: 'Mama Tunde Kitchen',
      shortDescription: 'Everyday amala, ewedu, gbegiri, and assorted meat ladled straight from the pot.',
      imageUrl: 'asset://swallow',
      cuisines: ['nigerian', 'swallow'],
      dietaryOptions: ['spicy', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Surulere',
      city: 'Lagos',
      reviews: [
        ['demo', 5, 'Soft amala with authentic gbegiri richness.'],
        ['chidi', 4, 'Quick lunch staple near Stadium bus stop.'],
      ], // avg 4.5 (tie group)
    },
    1,
  ),
  r(
    {
      name: 'Suya Spot Gbagada',
      shortDescription: 'Thinly sliced beef and ram skewers dusted with toasted yaji and sliced onions.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill'],
      dietaryOptions: ['halal', 'gluten-free', 'spicy'],
      priceTier: 1,
      deliveryTimeMinutes: 20,
      isOpenNow: true,
      neighborhood: 'Gbagada',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Crispy edges and punchy yaji pepper mix.'],
        ['chidi', 4, 'Fresh off the grill late in the evening.'],
      ], // avg 4.5 (tie group)
    },
    2,
  ),
  r(
    {
      name: 'Iya Risi Bodija',
      shortDescription: 'Classic Ibadan canteen serving fluffy pounded yam, ila alasepo, and goat meat.',
      imageUrl: 'asset://swallow',
      cuisines: ['nigerian', 'swallow'],
      dietaryOptions: ['dairy-free', 'gluten-free'],
      priceTier: 1,
      deliveryTimeMinutes: 22,
      isOpenNow: true,
      neighborhood: 'Bodija',
      city: 'Ibadan',
      reviews: [
        ['chidi', 5, 'Tastes just like Sunday lunch at home.'],
        ['demo', 5, 'Unbeatable value for the quality of soup.'],
      ], // avg 5.0
    },
    3,
  ),
  r(
    {
      name: 'Keke Pot Gwarinpa',
      shortDescription: 'Hot spiced beans, dodo slices, and comforting stew bowls made for quick lunches.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'jollof'],
      dietaryOptions: ['vegan', 'vegetarian', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 28,
      isOpenNow: true,
      neighborhood: 'Gwarinpa',
      city: 'Abuja',
      reviews: [
        ['zainab', 4, 'Plantain was sweet and well-fried.'],
        ['chidi', 4, 'Solid affordable combo when working late.'],
      ], // avg 4.0
    },
    4,
  ),
  r(
    {
      name: 'Pepper Corner Surulere',
      shortDescription: 'Steaming catfish and goat-meat bowls scented with scent leaf and uziza seeds.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup', 'nigerian'],
      dietaryOptions: ['gluten-free', 'spicy', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Surulere',
      city: 'Lagos',
      reviews: [
        ['demo', 4, 'Aromatic broth that hits the spot on rainy nights.'],
        ['zainab', 5, 'Proper uziza heat without overpowering the fish.'],
      ], // avg 4.5 (tie group)
    },
    5,
  ),
  r(
    {
      name: 'Abuja Rice Shack',
      shortDescription: 'Party-style rice, fried plantain cubes, coleslaw, and grilled chicken wings.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof'],
      dietaryOptions: ['halal', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 18,
      isOpenNow: false,
      neighborhood: 'Wuse II',
      city: 'Abuja',
      reviews: [
        ['chidi', 4, 'Fluffy grains and neat takeaway packaging.'],
        ['demo', 3, 'Good lunch box, slightly mild pepper today.'],
      ], // avg 3.5
    },
    6,
  ),
  r(
    {
      name: 'Zobo & Puff Yaba',
      shortDescription: 'Warm golden puff-puff, meat pies, and chilled hibiscus drinks made every morning.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian', 'vegan', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 15,
      isOpenNow: true,
      neighborhood: 'Yaba',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Soft, airy puff-puff that stays warm in transit.'],
        ['chidi', 4, 'Refreshing zobo with a nice ginger kick.'],
      ], // avg 4.5 (tie group)
    },
    7,
  ),
  r(
    {
      name: 'Bole Alley PH',
      shortDescription: 'Roadside-inspired roasted plantain paired with spicy mackerel and palm oil sauce.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'nigerian'],
      dietaryOptions: ['gluten-free', 'spicy', 'dairy-free'],
      priceTier: 1,
      deliveryTimeMinutes: 27,
      isOpenNow: true,
      neighborhood: 'GRA Phase 2',
      city: 'Port Harcourt',
      reviews: [
        ['demo', 5, 'Authentic Port Harcourt bole flavor and generous fish.'],
        ['chidi', 5, 'Best sauce ratio I have ordered all week.'],
        ['zainab', 4, 'Plantain could be slightly softer, still delicious.'],
      ], // avg 4.7
    },
    8,
  ),
  r(
    {
      name: 'Ofada Hut Gbagada',
      shortDescription: 'Local unpolished rice wrapped in leaves with green ayamase stew and boiled egg.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'jollof'],
      dietaryOptions: ['spicy', 'gluten-free'],
      priceTier: 1,
      deliveryTimeMinutes: 32,
      isOpenNow: false,
      neighborhood: 'Gbagada',
      city: 'Lagos',
      reviews: [
        ['zainab', 4, 'Rich locust bean aroma in the ayamase.'],
        ['chidi', 3, 'Tasty sauce though delivery ran five minutes late.'],
      ], // avg 3.5
    },
    9,
  ),
  r(
    {
      name: 'Mai Shai Hub Wuse',
      shortDescription: 'Quick griddled noodles, egg toast, and spiced tea served fresh around the clock.',
      imageUrl: 'asset://continental',
      cuisines: ['continental', 'nigerian'],
      dietaryOptions: ['halal', 'vegetarian'],
      priceTier: 1,
      deliveryTimeMinutes: 16,
      isOpenNow: true,
      neighborhood: 'Wuse II',
      city: 'Abuja',
      reviews: [
        ['chidi', 4, 'Fast midnight comfort meal with crispy toast.'],
      ], // avg 4.0
    },
    10,
  ),
  r(
    {
      name: 'Eba & Soup Express',
      shortDescription: 'Yellow garri, smooth semo, ogbono, and okra bowls packed hot for office desks.',
      imageUrl: 'asset://swallow',
      cuisines: ['swallow', 'nigerian'],
      dietaryOptions: ['dairy-free', 'gluten-free'],
      priceTier: 1,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Yaba',
      city: 'Lagos',
      reviews: [
        ['demo', 4, 'Draw soup stayed thick and hot inside the bowl.'],
        ['zainab', 3, 'Fair portion size for the budget tier.'],
      ], // avg 3.5
    },
    11,
  ),
  r(
    {
      name: 'Masa & Miyan Spot',
      shortDescription: 'Fluffy fermented rice cakes served beside spiced vegetable miyan taushe soup.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'swallow'],
      dietaryOptions: ['halal', 'vegetarian', 'gluten-free'],
      priceTier: 1,
      deliveryTimeMinutes: 26,
      isOpenNow: true,
      neighborhood: 'Gwarinpa',
      city: 'Abuja',
      reviews: [
        ['zainab', 5, 'Soft golden masa just like Kano mornings.'],
        ['demo', 4, 'Very comforting peanut soup pairing.'],
      ], // avg 4.5 (tie group)
    },
    12,
  ),
  r(
    {
      name: 'Chin-Chin Bakehouse',
      shortDescription: 'Crunchy nutmeg-spiced chin-chin pouches, coconut candy, and shortbread bites.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian'],
      priceTier: 1,
      deliveryTimeMinutes: 24,
      isOpenNow: true,
      neighborhood: 'Bodija',
      city: 'Ibadan',
      reviews: [], // 0 reviews (New badge)
    },
    13,
  ),
  r(
    {
      name: 'Buka Corner Bodija',
      shortDescription: 'Freshly cooked beans porridge, yam pottage, and stewed fish at everyday prices.',
      imageUrl: 'asset://default',
      cuisines: ['nigerian'],
      dietaryOptions: ['vegan', 'vegetarian', 'dairy-free', 'gluten-free'],
      priceTier: 1,
      deliveryTimeMinutes: 29,
      isOpenNow: false,
      neighborhood: 'Bodija',
      city: 'Ibadan',
      reviews: [
        ['chidi', 4, 'Homestyle asaro with sweet palm oil finish.'],
        ['zainab', 4, 'Consistently warm and filling.'],
      ], // avg 4.0
    },
    14,
  ),

  // --- TIER 2: Mid-range (₦1,500–₦4,000) — 18 restaurants ---
  r(
    {
      name: 'Jollof Republic Lekki',
      shortDescription: 'Slow-cooked party rice paired with honey-glazed wings, moi-moi, and sweet dodo.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'nigerian'],
      dietaryOptions: ['halal', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Lekki Phase 1',
      city: 'Lagos',
      lat: 6.4474,
      lng: 3.4723,
      reviews: [
        ['demo', 5, 'Rich tomato base and crisp wings every order.'],
        ['chidi', 4, 'Dependable weekend favorite for the whole house.'],
      ], // avg 4.5 (tie group)
    },
    15,
  ),
  r(
    {
      name: 'Kilishi & Grill House',
      shortDescription: 'Spiced beef skewers, charcoal-roasted chicken thighs, and fresh cucumber slaw.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill'],
      dietaryOptions: ['halal', 'gluten-free', 'spicy', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 35,
      isOpenNow: true,
      neighborhood: 'Wuse II',
      city: 'Abuja',
      reviews: [
        ['zainab', 5, 'Smoky marinade goes deep into the chicken.'],
        ['chidi', 5, 'Crisp packaging kept everything hot across town.'],
      ], // avg 5.0
    },
    16,
  ),
  r(
    {
      name: 'Yellow Chilli Express',
      shortDescription: 'Traditional fisherman soup, edikang ikong, and neat pounded yam bowls.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup', 'swallow', 'nigerian'],
      dietaryOptions: ['spicy', 'gluten-free'],
      priceTier: 2,
      deliveryTimeMinutes: 34,
      isOpenNow: true,
      neighborhood: 'Ikeja GRA',
      city: 'Lagos',
      reviews: [
        ['chidi', 5, 'Seafood broth tastes wonderfully fresh.'],
        ['demo', 4, 'Well-seasoned soup with generous prawns.'],
        ['zainab', 4, 'Slightly pricey sides, great main bowl.'],
      ], // avg 4.3
    },
    17,
  ),
  r(
    {
      name: 'Amala Haven Surulere',
      shortDescription: 'Silky brown yam flour swallow served with assorted tripe, shaki, and ewedu.',
      imageUrl: 'asset://swallow',
      cuisines: ['swallow', 'nigerian'],
      dietaryOptions: ['dairy-free', 'spicy'],
      priceTier: 2,
      deliveryTimeMinutes: 25,
      isOpenNow: true,
      neighborhood: 'Surulere',
      city: 'Lagos',
      reviews: [
        ['demo', 5, 'Zero lumps and deeply savory meat stock.'],
        ['chidi', 4, 'Packed neatly so soup never spills.'],
      ], // avg 4.5 (tie group)
    },
    18,
  ),
  r(
    {
      name: 'Calabar Pot Lekki',
      shortDescription: 'Vegetable-rich afang, editan, and fragrant periwinkle dishes cooked to order.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'swallow'],
      dietaryOptions: ['gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 38,
      isOpenNow: true,
      neighborhood: 'Lekki Phase 1',
      city: 'Lagos',
      reviews: [
        ['zainab', 4, 'Generous fresh greens and rich stockfish flavor.'],
        ['demo', 5, 'Best afang on this side of the bridge.'],
      ], // avg 4.5 (tie group)
    },
    19,
  ),
  r(
    {
      name: 'Spice Bowl VI',
      shortDescription: 'Fiery ram and turkey broth infused with calabash nutmeg and fresh peppers.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup'],
      dietaryOptions: ['halal', 'spicy', 'gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 30,
      isOpenNow: false,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['chidi', 4, 'Clear aromatic broth, lovely ginger warmth.'],
        ['zainab', 3, 'Good flavor, wish the yam side was bigger.'],
      ], // avg 3.5
    },
    20,
  ),
  r(
    {
      name: 'Eko Bistro Yaba',
      shortDescription: 'Loaded pasta bowls, crispy chicken burgers, and chilled citrus spritzers.',
      imageUrl: 'asset://continental',
      cuisines: ['continental'],
      dietaryOptions: ['halal', 'vegetarian'],
      priceTier: 2,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Yaba',
      city: 'Lagos',
      reviews: [
        ['demo', 4, 'Creamy alfredo pasta arrived al dente.'],
        ['chidi', 4, 'Great burger bun and seasoned fries.'],
      ], // avg 4.0
    },
    21,
  ),
  r(
    {
      name: 'Island Creamery Lekki',
      shortDescription: 'Small-batch hibiscus sorbet, coconut gelato, and warm chocolate lava cakes.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian', 'gluten-free'],
      priceTier: 2,
      deliveryTimeMinutes: 26,
      isOpenNow: true,
      neighborhood: 'Lekki Phase 1',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Hibiscus sorbet is bright and refreshing.'],
        ['demo', 5, 'Insulated pack kept the gelato completely firm.'],
      ], // avg 5.0
    },
    22,
  ),
  r(
    {
      name: 'Asun Lounge Ikeja',
      shortDescription: 'Tender chopped goat meat tossed in habanero, green bell peppers, and garlic.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'pepper-soup'],
      dietaryOptions: ['spicy', 'gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 33,
      isOpenNow: true,
      neighborhood: 'Ikeja GRA',
      city: 'Lagos',
      reviews: [
        ['chidi', 4, 'Properly tender goat bites with bright onion crunch.'],
        ['zainab', 4, 'Pairs nicely with chilled malt.'],
      ], // avg 4.0
    },
    23,
  ),
  r(
    {
      name: 'Naija Rice Co. Gwarinpa',
      shortDescription: 'Savory coconut rice, jambalaya twists, and grilled tilapia fillets.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'continental'],
      dietaryOptions: ['halal', 'gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 36,
      isOpenNow: false,
      neighborhood: 'Gwarinpa',
      city: 'Abuja',
      reviews: [
        ['zainab', 4, 'Coconut rice was wonderfully fragrant.'],
      ], // avg 4.0
    },
    24,
  ),
  r(
    {
      name: 'Owerri Kitchen PH',
      shortDescription: 'Velvety oha, nsala white soup, and fresh palm wine served beside soft fufu.',
      imageUrl: 'asset://swallow',
      cuisines: ['swallow', 'pepper-soup', 'nigerian'],
      dietaryOptions: ['gluten-free', 'dairy-free', 'spicy'],
      priceTier: 2,
      deliveryTimeMinutes: 31,
      isOpenNow: true,
      neighborhood: 'GRA Phase 2',
      city: 'Port Harcourt',
      reviews: [
        ['chidi', 5, 'Fragrant oha leaves and rich thick stock.'],
        ['demo', 4, 'Generous protein and tidy leak-proof containers.'],
      ], // avg 4.5 (tie group)
    },
    25,
  ),
  r(
    {
      name: 'Sweet Tooth Wuse',
      shortDescription: 'Red velvet slices, salted caramel brownies, and freshly baked banana bread.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian'],
      priceTier: 2,
      deliveryTimeMinutes: 23,
      isOpenNow: true,
      neighborhood: 'Wuse II',
      city: 'Abuja',
      reviews: [
        ['demo', 5, 'Moist banana bread with real walnut crunch.'],
        ['zainab', 4, 'Sweetness is balanced and frosting is light.'],
      ], // avg 4.5 (tie group)
    },
    26,
  ),
  r(
    {
      name: 'Green Leaf Bowl VI',
      shortDescription: 'Roasted sweet potato salads, plantain grain bowls, and herbal dressings.',
      imageUrl: 'asset://continental',
      cuisines: ['continental'],
      dietaryOptions: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 28,
      isOpenNow: true,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['zainab', 4, 'Crisp greens and flavorful ginger-lime dressing.'],
        ['chidi', 4, 'Fresh lighter lunch option on the island.'],
      ], // avg 4.0
    },
    27,
  ),
  r(
    {
      name: 'Heritage Table Bodija',
      shortDescription: 'Traditional claypot slow-braised lamb stews, yam porridge, and toasted corn.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'swallow'],
      dietaryOptions: ['halal', 'gluten-free', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 37,
      isOpenNow: true,
      neighborhood: 'Bodija',
      city: 'Ibadan',
      reviews: [
        ['demo', 5, 'Rich earthy aroma from the slow-braised lamb.'],
        ['chidi', 4, 'Deep flavor and super tender meat.'],
      ], // avg 4.5 (tie group)
    },
    28,
  ),
  r(
    {
      name: 'Suya Boulevard Ikeja',
      shortDescription: 'Late-night platters of beef, gizzard, and kidney grilled to order with lime.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill'],
      dietaryOptions: ['halal', 'spicy', 'gluten-free'],
      priceTier: 2,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Ikeja GRA',
      city: 'Lagos',
      reviews: [
        ['chidi', 3, 'Decent gizzard suya, onions could be fresher.'],
        ['zainab', 4, 'Good late-night grill flavor.'],
      ], // avg 3.5
    },
    29,
  ),
  r(
    {
      name: 'Maitama Spice Box',
      shortDescription: 'Basmati party rice, grilled prawn skewers, and spiced bean cakes.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'suya-and-grill'],
      dietaryOptions: ['halal', 'dairy-free', 'spicy'],
      priceTier: 2,
      deliveryTimeMinutes: 39,
      isOpenNow: false,
      neighborhood: 'Maitama',
      city: 'Abuja',
      reviews: [
        ['zainab', 5, 'Fragrant basmati rice with zero sogginess.'],
        ['demo', 4, 'Prawns were juicy and lightly spiced.'],
      ], // avg 4.5 (tie group)
    },
    30,
  ),
  r(
    {
      name: 'Garden Wrap Gbagada',
      shortDescription: 'Toasted flatbread wraps filled with marinated chicken, crisp lettuce, and garlic dip.',
      imageUrl: 'asset://continental',
      cuisines: ['continental'],
      dietaryOptions: ['halal', 'vegetarian'],
      priceTier: 2,
      deliveryTimeMinutes: 21,
      isOpenNow: true,
      neighborhood: 'Gbagada',
      city: 'Lagos',
      reviews: [], // 0 reviews (New badge)
    },
    31,
  ),
  r(
    {
      name: 'Rivers Catfish Pot',
      shortDescription: 'Fresh point-and-kill style river fish simmered in fragrant peppers and herbs.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup'],
      dietaryOptions: ['gluten-free', 'spicy', 'dairy-free'],
      priceTier: 2,
      deliveryTimeMinutes: 34,
      isOpenNow: true,
      neighborhood: 'GRA Phase 2',
      city: 'Port Harcourt',
      reviews: [
        ['demo', 4, 'Fresh catfish steaks with balanced broth heat.'],
        ['chidi', 5, 'Really shines with the soft boiled yam chunks.'],
      ], // avg 4.5 (tie group)
    },
    32,
  ),

  // --- TIER 3: Upscale (₦4,000–₦8,000) — 14 restaurants ---
  r(
    {
      name: 'Ikoyi Fire & Rice',
      shortDescription: 'Elevated Nigerian rice platters served alongside braised short rib and plantain.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'nigerian', 'continental'],
      dietaryOptions: ['dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 40,
      isOpenNow: true,
      neighborhood: 'Ikoyi',
      city: 'Lagos',
      lat: 6.4549,
      lng: 3.4346,
      reviews: [
        ['demo', 5, 'Short rib melted off the bone beside fragrant rice.'],
        ['chidi', 5, 'Polished presentation even in delivery boxes.'],
      ], // avg 5.0
    },
    33,
  ),
  r(
    {
      name: 'Victoria Grillhouse',
      shortDescription: 'Flame-seared ribeye, lamb chops, and suya-rubbed jumbo prawns with herb butter.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'continental'],
      dietaryOptions: ['gluten-free', 'halal'],
      priceTier: 3,
      deliveryTimeMinutes: 42,
      isOpenNow: true,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Cooked accurately to medium-rare on arrival.'],
        ['chidi', 4, 'Herb butter really elevates the lamb chops.'],
      ], // avg 4.5 (tie group)
    },
    34,
  ),
  r(
    {
      name: 'Maitama Courtyard',
      shortDescription: 'Modern northern grilling paired with artisanal flatbreads and spiced tahini dips.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'nigerian'],
      dietaryOptions: ['halal', 'spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 35,
      isOpenNow: true,
      neighborhood: 'Maitama',
      city: 'Abuja',
      reviews: [
        ['zainab', 4, 'Generous mezze-style grill platter for sharing.'],
        ['demo', 4, 'Loved the smoky lamb skewers.'],
      ], // avg 4.0
    },
    35,
  ),
  r(
    {
      name: 'Ocean Breeze VI',
      shortDescription: 'Coastal pepper broth brimming with tiger prawns, calamari, and croaker fillets.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup', 'continental'],
      dietaryOptions: ['gluten-free', 'spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 44,
      isOpenNow: false,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['chidi', 5, 'Clean seafood flavors and generous croaker pieces.'],
        ['zainab', 4, 'Broth has a fragrant, lingering warmth.'],
      ], // avg 4.5 (tie group)
    },
    36,
  ),
  r(
    {
      name: 'Bistro Eleven Ikeja',
      shortDescription: 'Wood-fired flatbreads, truffle mushroom risotto, and seared salmon plates.',
      imageUrl: 'asset://continental',
      cuisines: ['continental'],
      dietaryOptions: ['vegetarian', 'gluten-free'],
      priceTier: 3,
      deliveryTimeMinutes: 38,
      isOpenNow: true,
      neighborhood: 'Ikeja GRA',
      city: 'Lagos',
      reviews: [
        ['demo', 4, 'Crisp salmon skin and velvety risotto.'],
        ['zainab', 5, 'One of the best mushroom dishes in Ikeja.'],
      ], // avg 4.5 (tie group)
    },
    37,
  ),
  r(
    {
      name: 'Cocoa & Crumb Ikoyi',
      shortDescription: 'Artisan French patisserie featuring Nigerian dark chocolate tarts and macarons.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts', 'continental'],
      dietaryOptions: ['vegetarian'],
      priceTier: 3,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Ikoyi',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Silky dark chocolate ganache with sea salt finish.'],
        ['demo', 4, 'Delicate pastry shell arrived completely intact.'],
      ], // avg 4.5 (tie group)
    },
    38,
  ),
  r(
    {
      name: 'Lekki Smoke Kitchen',
      shortDescription: 'Slow-smoked brisket tacos, spicy glazed ribs, and crispy cassava fries.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'continental'],
      dietaryOptions: ['spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 45,
      isOpenNow: true,
      neighborhood: 'Lekki Phase 1',
      city: 'Lagos',
      reviews: [
        ['chidi', 4, 'Bark on the brisket was impressively tender.'],
        ['demo', 4, 'Cassava fries stayed surprisingly crisp.'],
      ], // avg 4.0
    },
    39,
  ),
  r(
    {
      name: 'Creekside Feast PH',
      shortDescription: 'Refined coastal native soup, grilled whole barracuda, and pounded plantain.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup', 'swallow', 'nigerian'],
      dietaryOptions: ['gluten-free', 'spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 41,
      isOpenNow: true,
      neighborhood: 'GRA Phase 2',
      city: 'Port Harcourt',
      reviews: [
        ['chidi', 5, 'Native soup had authentic periwinkle richness.'],
        ['zainab', 5, 'Barracuda was flaky and well-seasoned.'],
      ], // avg 5.0
    },
    40,
  ),
  r(
    {
      name: 'Gwarinpa Terrace',
      shortDescription: 'Slow-cooked lamb shanks, saffron rice, and crisp garden greens in warm spices.',
      imageUrl: 'asset://continental',
      cuisines: ['continental', 'jollof'],
      dietaryOptions: ['halal', 'gluten-free'],
      priceTier: 3,
      deliveryTimeMinutes: 39,
      isOpenNow: false,
      neighborhood: 'Gwarinpa',
      city: 'Abuja',
      reviews: [
        ['zainab', 4, 'Flavorful saffron rice and generous lamb shank.'],
      ], // avg 4.0
    },
    41,
  ),
  r(
    {
      name: 'Lagoon Pastry Studio',
      shortDescription: 'Seasonal mango cheesecakes, spiced pear tarts, and espresso tiramisu cups.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian'],
      priceTier: 3,
      deliveryTimeMinutes: 30,
      isOpenNow: true,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['demo', 4, 'Mango cheesecake is bright and not overly sweet.'],
        ['chidi', 3, 'Lovely tiramisu, wished for a stronger coffee soak.'],
      ], // avg 3.5
    },
    42,
  ),
  r(
    {
      name: 'Bodija Heritage Dining',
      shortDescription: 'Refined Yoruba classics featuring honey-bean mash, turkey stew, and steamed rice.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'jollof', 'swallow'],
      dietaryOptions: ['dairy-free', 'spicy'],
      priceTier: 3,
      deliveryTimeMinutes: 36,
      isOpenNow: true,
      neighborhood: 'Bodija',
      city: 'Ibadan',
      reviews: [
        ['chidi', 4, 'Clean modern take on traditional favorites.'],
        ['demo', 4, 'Warm hospitality reflected in careful packing.'],
      ], // avg 4.0
    },
    43,
  ),
  r(
    {
      name: 'Ikoyi Broth Bar',
      shortDescription: 'Slow-simmered oxtail and boneless goat broths garnished with fresh basil.',
      imageUrl: 'asset://pepper-soup',
      cuisines: ['pepper-soup'],
      dietaryOptions: ['halal', 'gluten-free', 'spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 35,
      isOpenNow: true,
      neighborhood: 'Ikoyi',
      city: 'Lagos',
      reviews: [], // 0 reviews (New badge)
    },
    44,
  ),
  r(
    {
      name: 'Green Table Maitama',
      shortDescription: 'Plant-forward tasting bowls with roasted yam, cashew cream, and crispy okra.',
      imageUrl: 'asset://continental',
      cuisines: ['continental', 'nigerian'],
      dietaryOptions: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 37,
      isOpenNow: false,
      neighborhood: 'Maitama',
      city: 'Abuja',
      reviews: [
        ['zainab', 5, 'Creative vegan plates full of real Nigerian character.'],
        ['demo', 4, 'Crispy okra garnish was a standout touch.'],
      ], // avg 4.5 (tie group)
    },
    45,
  ),
  r(
    {
      name: 'Surulere Flame Table',
      shortDescription: 'Sizzling seafood rice, peppered snail skewers, and sweet plantain boats.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'suya-and-grill'],
      dietaryOptions: ['spicy', 'dairy-free'],
      priceTier: 3,
      deliveryTimeMinutes: 40,
      isOpenNow: true,
      neighborhood: 'Surulere',
      city: 'Lagos',
      reviews: [
        ['chidi', 4, 'Tender snail bites with plenty of pepper crunch.'],
        ['zainab', 4, 'Comforting flavor for celebratory dinners.'],
      ], // avg 4.0
    },
    46,
  ),

  // --- TIER 4: Premium / Fine Dining (₦8,000+) — 8 restaurants ---
  r(
    {
      name: 'Nok-Style Garden Ikoyi',
      shortDescription: 'Contemporary tasting menus spotlighting suya-spiced duck, yam gnocchi, and zobo glaze.',
      imageUrl: 'asset://nigerian',
      cuisines: ['nigerian', 'continental'],
      dietaryOptions: ['dairy-free'],
      priceTier: 4,
      deliveryTimeMinutes: 50,
      isOpenNow: true,
      neighborhood: 'Ikoyi',
      city: 'Lagos',
      lat: 6.45,
      lng: 3.43,
      reviews: [
        ['demo', 5, 'Remarkable depth of flavor in every course.'],
        ['zainab', 5, 'Special-occasion standout with unforgettable glaze.'],
      ], // avg 5.0
    },
    47,
  ),
  r(
    {
      name: 'Zuma Peak Maitama',
      shortDescription: 'Prime dry-aged steaks, grilled lobster tail, and herb-crusted rack of lamb.',
      imageUrl: 'asset://suya-and-grill',
      cuisines: ['suya-and-grill', 'continental'],
      dietaryOptions: ['halal', 'gluten-free'],
      priceTier: 4,
      deliveryTimeMinutes: 48,
      isOpenNow: true,
      neighborhood: 'Maitama',
      city: 'Abuja',
      reviews: [
        ['chidi', 5, 'Lobster tail was sweet and impeccably cooked.'],
        ['zainab', 4, 'Steak arrived warm with rich peppercorn jus.'],
      ], // avg 4.5 (tie group)
    },
    48,
  ),
  r(
    {
      name: 'Atlantic Reserve VI',
      shortDescription: 'Line-caught grouper, lobster rice, and delicate saffron broth finished tableside.',
      imageUrl: 'asset://continental',
      cuisines: ['continental', 'pepper-soup', 'jollof'],
      dietaryOptions: ['gluten-free', 'dairy-free'],
      priceTier: 4,
      deliveryTimeMinutes: 52,
      isOpenNow: false,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['demo', 5, 'Fragrant lobster rice worth every naira.'],
        ['chidi', 4, 'Crisp grouper and balanced saffron broth.'],
      ], // avg 4.5 (tie group)
    },
    49,
  ),
  r(
    {
      name: 'Maison Sucree Ikoyi',
      shortDescription: 'Luxury celebration cakes, pistachio entremets, and single-origin chocolate bonbons.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts'],
      dietaryOptions: ['vegetarian'],
      priceTier: 4,
      deliveryTimeMinutes: 45,
      isOpenNow: true,
      neighborhood: 'Ikoyi',
      city: 'Lagos',
      reviews: [
        ['zainab', 5, 'Pistachio entremet had delicate silky layers.'],
        ['demo', 5, 'Stunning presentation box for gifting.'],
      ], // avg 5.0
    },
    50,
  ),
  r(
    {
      name: 'Eko Heritage Vault',
      shortDescription: 'Refined tasting plates of pounded yam veloute, spiced rabbit, and heirloom soups.',
      imageUrl: 'asset://swallow',
      cuisines: ['swallow', 'nigerian', 'pepper-soup'],
      dietaryOptions: ['gluten-free', 'spicy'],
      priceTier: 4,
      deliveryTimeMinutes: 55,
      isOpenNow: true,
      neighborhood: 'Victoria Island',
      city: 'Lagos',
      reviews: [
        ['chidi', 4, 'Inventive homage to classic Lagos flavors.'],
        ['zainab', 5, 'Memorable aromatic broth starter.'],
      ], // avg 4.5 (tie group)
    },
    51,
  ),
  r(
    {
      name: 'Waterfront Prime Lekki',
      shortDescription: 'Wagyu skewers, smoky crab rice, and aged balsamic-glazed roasted figs.',
      imageUrl: 'asset://jollof',
      cuisines: ['jollof', 'suya-and-grill', 'continental'],
      dietaryOptions: ['halal', 'dairy-free'],
      priceTier: 4,
      deliveryTimeMinutes: 46,
      isOpenNow: true,
      neighborhood: 'Lekki Phase 1',
      city: 'Lagos',
      reviews: [
        ['demo', 5, 'Crab rice carries incredible sweet-savory balance.'],
        ['chidi', 4, 'Skewers stayed tender despite the longer trip.'],
      ], // avg 4.5 (tie group)
    },
    52,
  ),
  r(
    {
      name: 'Crown Table PH',
      shortDescription: 'Executive coastal seafood towers, grilled jumbo tiger prawns, and fine pastries.',
      imageUrl: 'asset://continental',
      cuisines: ['continental', 'desserts'],
      dietaryOptions: ['gluten-free'],
      priceTier: 4,
      deliveryTimeMinutes: 49,
      isOpenNow: false,
      neighborhood: 'GRA Phase 2',
      city: 'Port Harcourt',
      reviews: [
        ['zainab', 4, 'Lavish seafood platter with bright citrus aioli.'],
      ], // avg 4.0
    },
    53,
  ),
  r(
    {
      name: 'Velvet Room Ikeja',
      shortDescription: 'Intimate chef-led dessert flights pairing local honey, dark cocoa, and espresso.',
      imageUrl: 'asset://desserts',
      cuisines: ['desserts', 'continental'],
      dietaryOptions: ['vegetarian', 'vegan'],
      priceTier: 4,
      deliveryTimeMinutes: 44,
      isOpenNow: false,
      neighborhood: 'Ikeja GRA',
      city: 'Lagos',
      reviews: [], // 0 reviews (New badge)
    },
    54,
  ),
];
