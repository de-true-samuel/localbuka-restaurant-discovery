# ADR-006: Naming Convention & Uniform Error Envelope

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Mismatched field casing (`price_tier` vs `priceTier`) and inconsistent error payloads across endpoints are common sources of frontend/backend integration bugs.

## Options Considered
1. **`snake_case` DB + `camelCase` API/TS with repository mappers & uniform `{ error }` envelope:** Idiomatic SQL and idiomatic TypeScript/JSON, strict separation at the repository boundary, predictable client error handling.
2. **`snake_case` everywhere (DB, API, and TS):** Removes mapping code, but feels unidiomatic in React Native/TypeScript components and mixes styles with JS/TS libraries.
3. **Ad-hoc per-endpoint error shapes:** Faster initially, but forces brittle error parsing across the frontend `apiClient`.

## Decision
- **Database columns:** strictly `snake_case` (`price_tier`, `delivery_time_minutes`, `is_open_now`, `review_count`, `short_description`, `image_url`, `created_at`).
- **API JSON, query params, and TypeScript DTOs:** strictly `camelCase`.
- Mapping occurs exclusively inside `backend/src/repositories/`.
- Every non-2xx API response returns `{ error: { code, message, fieldErrors?, requestId } }`.

## Consequences
+ Single predictable contract for frontend `apiClient` parsing and Zod validation errors.
+ Raw database columns never leak to clients.
- Requires small, explicit mapper functions in each repository.

## What Would Change This Decision
Adopting an external standard such as RFC 9457 Problem Details (`application/problem+json`) across a broader platform.
