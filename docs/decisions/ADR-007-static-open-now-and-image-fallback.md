# ADR-007: Static `is_open_now` Boolean & Image Fallback Strategy

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Restaurants need an open/closed filter and appetizing visual cards, but demos and automated tests run across arbitrary time zones and potentially offline environments.

## Decision
- Store `is_open_now` as a static boolean integer (`0`/`1`) in SQLite for MVP (~75% open, ~25% closed) so tests and demos behave identically regardless of clock/timezone.
- Attach an `onError` handler on every `RestaurantCard` and detail hero image to fall back gracefully to a bundled local asset in `frontend/assets/` so broken URLs never render blank boxes. *(Final remote-placeholder vs 100%-local decision tracked in `OQ-2`.)*

## Consequences
+ Deterministic `openNow` test assertions and zero flaky clock bugs.
+ Zero blank grey image boxes even offline.
- Does not reflect real-time Nigerian business hours until structured schedules are added.

## What Would Change This Decision
Production release requiring real-time opening hours evaluated in `Africa/Lagos` (WAT) and CDN-hosted merchant photography.
