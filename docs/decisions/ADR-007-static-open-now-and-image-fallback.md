# ADR-007: Static `is_open_now` Boolean & Image Fallback Strategy

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Restaurants need an open/closed filter and appetizing visual cards, but demos and automated tests run across arbitrary time zones and potentially offline environments.

## Decision
- Store `is_open_now` as a static boolean integer (`0`/`1`) in SQLite for MVP (~75% open, ~25% closed) so tests and demos behave identically regardless of clock/timezone.
- Use **100% locally bundled category images** in `frontend/assets/` (resolved `OQ-2`): 1 clean asset per core cuisine (`Nigerian`, `Suya and Grill`, `Swallow`, `Pepper Soup`, `Jollof`, `Continental`, `Desserts`) plus 1 generic fallback (`8` total). Store deterministic `asset://<slug>` keys in `restaurants.image_url` so the schema stays directly compatible with CDN HTTPS URLs later, and resolve them client-side via `resolveRestaurantImage(imageUrl)` with `default.png` fallback on unknown key or `onError`.

## Consequences
+ Deterministic `openNow` test assertions and zero flaky clock bugs.
+ Zero third-party image uptime dependency and crisp rendering during Expo Go demos and recordings.
+ Keeping `image_url` in the schema/API allows seamless migration to CDN URLs post-MVP.
- Adds 8 lightweight local asset files to the frontend bundle.

## What Would Change This Decision
Production release requiring real-time opening hours evaluated in `Africa/Lagos` (WAT) and CDN-hosted merchant photography.
