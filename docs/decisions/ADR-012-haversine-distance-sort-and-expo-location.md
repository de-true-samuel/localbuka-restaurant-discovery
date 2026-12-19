# ADR-012: Haversine Distance Sort & `expo-location`
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
The schema already includes nullable `latitude` and `longitude` columns on `restaurants`, but only **4 of 55** seeded restaurants currently have coordinates (`51` are `null`), and the API does not support distance sorting. Task `B-04` adds `"Nearest"` discovery ordering using foreground device location while preserving SQLite simplicity and graceful permission handling.

## Options Considered
1. **PostGIS / SpatiaLite extension:** Ideal for millions of geo-indexed rows, but breaks zero-dependency SQLite setup and `$0` portability.
2. **Pure TypeScript Haversine calculation on the backend + `expo-location` on mobile:** Accurate great-circle distance for 55 (or low thousands of) rows, zero native DB extensions, 100% Expo Go compatible, and fully deterministic for cursor pagination and tests.

## Decision
- Populate realistic deterministic Nigerian coordinates for **all 55** seeded restaurants in `backend/src/db/seedData.ts` anchored to real neighborhood centers (`Lekki Phase 1`, `Victoria Island`, `Ikoyi`, `Yaba`, `Surulere`, `Ikeja GRA`, `Gbagada`, `Wuse II`, `Gwarinpa`, `Maitama`, `Bodija`, `GRA Phase 2`) with small deterministic offsets; keep `latitude`/`longitude` columns nullable in `schema.sql` for portability.
- Add pure TypeScript Haversine helper (`backend/src/utils/geo.ts`) returning km rounded to 1 decimal place.
- Extend `GET /api/v1/restaurants`:
  - Add `sort=distance` (default `order=asc`).
  - Support optional `lat` (`-90..90`) and `lng` (`-180..180`); **both are required together** when `sort=distance` (missing, partial, empty, or out-of-range values return `400 VALIDATION_ERROR` with `fieldErrors`).
  - Include optional `distanceKm` on restaurant DTOs whenever valid `lat`/`lng` are provided.
  - Canonicalize `lat`/`lng` rounded to `4` decimal places in `filterHash` so cursor binding stays stable without float-noise mismatches.
  - Sort restaurants with `null` coordinates **last** on `distance ASC`, and tie-break equal distances deterministically by `id ASC` across keyset cursor pages.
- On the frontend, install `expo-location` via `npx expo install`, add `useUserLocation` (foreground permission + `getCurrentPositionAsync`), add `"Nearest"` to `FilterControlsBar`, render formatted `distanceKm` (e.g., `2.4 km`) on `RestaurantCard` and `RestaurantDetailScreen` when present, and degrade gracefully with a clear non-blocking message if permission is denied or location fails.

## Consequences
+ Zero external geocoding/mapping APIs or costs; works seamlessly in Expo Go.
+ Preserves exact deterministic pagination and `id ASC` tie-breaking consistent with `ADR-003`.
- Computing Haversine in Node requires loading candidate rows matching non-geo filters; fine for 55–5,000 rows, not for 1M rows.

## What Would Change This Decision
Scaling to tens of thousands+ restaurants or requiring polygon/radius queries — migrate to PostgreSQL + PostGIS (`ST_DWithin` / GiST index) or geo-indexed search.
