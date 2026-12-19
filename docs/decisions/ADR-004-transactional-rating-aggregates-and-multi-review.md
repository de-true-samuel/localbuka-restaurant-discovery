# ADR-004: Transactional Rating Aggregates & Multi-Review Policy

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
`restaurants.rating` and `restaurants.review_count` must stay consistent with rows in `reviews` when users submit new reviews, and reviewers should be able to test repeated submissions smoothly during demos.

## Options Considered
1. **Single SQLite transaction recomputing `COUNT`/`AVG` from `reviews`:** Always exact, zero drift between list and detail views.
2. **Compute aggregates on every read query:** Avoids denormalized columns, but complicates indexed sorting and cursor pagination by `rating`.
3. **Incremental running average update:** Faster writes at scale, but prone to rounding drift.

## Decision
Store denormalized `rating` and `review_count` on `restaurants`, recompute both from `reviews` inside a single SQLite transaction on every `POST /restaurants/:id/reviews`, and return `restaurantSummary` in the `201` response for instant UI sync. Allow multiple reviews per user per restaurant (no `UNIQUE(restaurant_id, user_id)` constraint) in MVP.

## Consequences
+ Exact consistency and indexed `rating` cursor sorting.
+ Instant cross-screen sync without a second round-trip.
- Multiple reviews per user simplify demoing but require anti-spam/edit controls in production (tracked in `OQ-5` and [OPERATIONS.md](../OPERATIONS.md)).

## What Would Change This Decision
Product decision to limit users to one editable review per restaurant, or high write contention requiring async/incremental aggregation.
