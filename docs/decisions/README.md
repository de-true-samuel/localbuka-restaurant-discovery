# Architecture Decision Records (ADRs)

Short records documenting why key technical choices were made, what alternatives were considered, and what would trigger revisiting each decision.

| ADR | Decision | Status |
| --- | --- | --- |
| [ADR-001](ADR-001-tech-stack-typescript-express-expo.md) | Single-language TypeScript stack with Express and React Native (Expo) | Accepted |
| [ADR-002](ADR-002-sqlite-better-sqlite3-normalized-schema.md) | SQLite (`better-sqlite3`) with raw parameterized SQL and normalized join tables | Accepted |
| [ADR-003](ADR-003-cursor-based-keyset-pagination.md) | Opaque keyset cursor pagination with `id ASC` tie-breaker | Accepted |
| [ADR-004](ADR-004-transactional-rating-aggregates-and-multi-review.md) | Transactional rating/review count aggregates & multiple reviews per user in MVP | Accepted |
| [ADR-005](ADR-005-jwt-auth-and-token-storage.md) | `bcryptjs` + pinned `HS256` JWT auth and platform-appropriate token storage | Accepted |
| [ADR-006](ADR-006-api-naming-and-error-envelope.md) | `snake_case` DB / `camelCase` API naming and uniform error envelope | Accepted |
| [ADR-007](ADR-007-static-open-now-and-image-fallback.md) | Static `is_open_now` boolean and deterministic image fallback strategy | Accepted |
| [ADR-008](ADR-008-search-escape-and-filter-boolean-semantics.md) | Escaped `LIKE` search across 3 fields and strict boolean filter validation | Accepted |
| [ADR-009](ADR-009-tiered-api-rate-limiting.md) | Tiered in-memory API rate limiting (`express-rate-limit`) with `TRUST_PROXY` | Accepted |
| [ADR-010](ADR-010-accessibility-audit-standards.md) | Zero-dependency accessibility audit and WCAG contrast standards | Accepted |
| [ADR-011](ADR-011-asyncstorage-offline-page-one-cache.md) | AsyncStorage page-1 default offline cache for Expo Go compatibility | Accepted |
| [ADR-012](ADR-012-haversine-distance-sort-and-expo-location.md) | Pure TS Haversine distance sort and `expo-location` foreground permissions | Accepted |
| [ADR-013](ADR-013-railway-backend-deployment.md) | Railway backend deployment (`railway.json`, `PORT=8080`) and ephemeral SQLite trade-off | Accepted |

## ADR Template

```markdown
# ADR-NNN: Short Title
- **Date:** YYYY-MM-DD
- **Status:** Proposed | Accepted | Superseded

## Context
...

## Options Considered
1. ...
2. ...

## Decision
...

## Consequences
+ ...
- ...

## What Would Change This Decision
...
```
