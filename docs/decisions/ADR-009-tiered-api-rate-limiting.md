# ADR-009: Tiered API Rate Limiting
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
With the MVP complete (`T-01`–`T-22`), the API exposes public discovery endpoints, authentication endpoints (`signup`, `login`), and authenticated review writes. Before deploying to a free-tier cloud host (`B-05`), basic abuse and brute-force protection is needed without introducing paid infrastructure or Redis.

## Options Considered
1. **Redis-backed distributed rate limiter (`rate-limiter-flexible` + Redis):** Accurate across multiple replicas, but adds cost, setup complexity, and violates the `$0` single-instance budget.
2. **In-memory `express-rate-limit` with tiered IP limiters:** Zero external services, native Express 5 compatibility, standard `RateLimit-*` / `Retry-After` headers, and trivial testability via injected config.
3. **No rate limiting:** Leaves `/auth/*` and `POST /reviews` exposed to rapid automated abuse once hosted publicly.

## Decision
Use `express-rate-limit` (in-memory store) mounted selectively with configurable limits passed through `createApp` options:
- `/api/v1/health` is **exempt** so liveness probes are never throttled.
- `/api/v1/auth/signup` and `/api/v1/auth/login` (strict): default `10` requests per `15 min` per IP.
- `POST /api/v1/restaurants/:id/reviews` (moderate): default `20` requests per `15 min` per IP.
- `GET /api/v1/restaurants*` and `GET /api/v1/filters` (generous): default `120` requests per `1 min` per IP.
- Add `TRUST_PROXY` env var (default `false`; set `1` behind Railway/reverse proxy so client IP extraction uses the first forwarded hop instead of the proxy address).
- Return the uniform error envelope on `429`: `{ error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later.", requestId } }` with `Retry-After` and standard `RateLimit-*` headers.
- Existing test suites remain unaffected because `createApp` accepts rate-limit disable/override options.

## Consequences
+ Protects auth and review endpoints from casual brute-force and flooding at `$0` cost.
+ Keeps error responses consistent with `ADR-006` and allows deterministic Supertest verification using small limits.
- In-memory counters reset on server restart and do not share state across multiple instances.
- Users behind shared NAT (e.g., office/campus Wi-Fi) share an IP bucket.

## What Would Change This Decision
Running multiple horizontally scaled API instances or observing coordinated abuse requiring persistent, shared counters — at which point swap the store to Redis.
