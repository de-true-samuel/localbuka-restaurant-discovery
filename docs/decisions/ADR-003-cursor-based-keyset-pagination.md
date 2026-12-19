# ADR-003: Opaque Keyset Cursor Pagination with `id ASC` Tie-Breaker

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Discovery lists paginate across 55+ restaurants (many with tied ratings, delivery times, or price tiers) and support infinite scroll (`FlatList`).

## Options Considered
1. **Keyset cursor pagination (`limit + 1` fetch):** Constant indexed seek `(sort_col, id)`, zero skipped/duplicated rows across ties or concurrent inserts, no expensive `COUNT(*)`.
2. **Offset pagination (`LIMIT`/`OFFSET`):** Easy to implement, but degrades linearly at deep pages and produces duplicates/skips when rows change mid-scroll.

## Decision
Encode opaque Base64URL cursors containing `{ v: 1, sort, order, value, id, filterHash }`. Always use `id ASC` as the secondary tie-breaker, validate cursor compatibility against active sort/order/filters (returning `400 INVALID_CURSOR` on mismatch), and fetch `limit + 1` rows to derive `hasMore`.

## Consequences
+ Deterministic traversal across tied ratings/delivery times with zero duplicates or skips.
+ Scales efficiently when migrated to PostgreSQL.
- Does not support jumping directly to arbitrary page numbers (acceptable for mobile infinite scroll).

## What Would Change This Decision
A desktop admin table explicitly requiring numbered page jumping (`Page 1, 2, 3...`).
