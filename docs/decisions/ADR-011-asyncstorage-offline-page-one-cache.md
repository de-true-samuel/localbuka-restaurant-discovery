# ADR-011: AsyncStorage Page-1 Offline Cache
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
During MVP, losing connectivity on initial launch leaves the user on `ErrorView` with no browseable restaurants until the network returns. Post-MVP task `B-03` adds lightweight offline resilience so returning users can still see the last successful default Discovery page with clear stale-data transparency.

## Options Considered
1. **`react-native-mmkv`:** Very fast native storage, but requires a custom dev client / native build and breaks **Expo Go** (`OQ-1`).
2. **Full `TanStack Query` + persistence refactor:** Powerful caching framework, but over-engineered for a single cached page and risks destabilizing existing tested hooks (`useRestaurantsDiscovery`).
3. **`@react-native-async-storage/async-storage` (pinned via `npx expo install`) + dedicated `discoveryCache.ts` helper:** 100% Expo Go compatible, minimal diff, zero hook rewrite, and easy to unit test.

## Decision
Use `@react-native-async-storage/async-storage` installed via `npx expo install` to persist `{ items, savedAt }` for the last successful **page-1 unfiltered/default** Discovery response (`q` empty, no active filters, default sort `rating desc`, `cursor` null):
- Store under a versioned key (`localbuka:discovery_cache:v1`) in `frontend/src/services/discoveryCache.ts`.
- Never cache filtered/search queries or paginated page-2+ appends as the default snapshot.
- On initial fetch failure caused by a **network or timeout error** (`isNetworkError === true`), if a valid cached payload exists, display the cached cards with an accessible banner (`accessibilityLiveRegion="polite"`): `"Showing cached results (offline)"`, formatted relative timestamp (`savedAt`), and a working **Retry** button.
- Corrupt or unreadable cache entries fail gracefully by ignoring the bad entry (never crashing boot), and logging non-sensitive warnings only when appropriate.
- Never present cached data as live server results.

## Consequences
+ Works cleanly in Expo Go on physical hardware with zero native rebuilds.
+ Keeps existing discovery hook semantics and tests intact while improving offline UX.
- Caches only page-1 default results; detail screens, reviews, and filtered searches still require connectivity.

## What Would Change This Decision
Moving to a custom Expo dev client with offline-first requirements across details, mutations, and full catalog sync — at which point evaluate `TanStack Query` + MMKV or local SQLite.
