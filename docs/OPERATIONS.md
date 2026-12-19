# OPERATIONS: Scaling, Security Roadmap, Risks & Post-MVP Bonuses

> **Related:** [ARCHITECTURE.md](ARCHITECTURE.md) | [REFLECTION.md](REFLECTION.md)

---

## 1. Scaling Blueprint (50 → 1,000,000 Restaurants & 100,000 DAU)

### What to Change FIRST
Migrate off **SQLite + `LIKE '%term%'`** to **Managed PostgreSQL** (connection pooling + read replicas) paired with a **dedicated search index** (Meilisearch / Typesense / OpenSearch) and **Redis** hot-query caching. SQLite's single-writer lock and leading-wildcard table scans are the first hard bottlenecks under 1M rows and 100k DAU.

### Search Evolution
1. **1k–50k rows:** PostgreSQL `pg_trgm` GIN indexes + `tsvector` Full-Text Search with weighted columns (`name` > `cuisine` > `short_description`).
2. **100k–1M+ rows:** Dedicated search engine with typo tolerance, prefix matching, faceted filter counts, geo-distance boosting, and Nigerian culinary synonyms (e.g., `"suya"` ↔ `"grill"`, `"swallow"` ↔ `"amala"` / `"eba"` / `"pounded yam"`).

### Database Evolution
- Managed PostgreSQL + **PgBouncer** connection pooling + read replicas for discovery traffic (>95% reads).
- Composite and partial indexes (e.g., `(rating DESC, id ASC) WHERE is_open_now = true`).
- Retain denormalized `rating` and `review_count` columns on `restaurants`; shift heavy recalculations to incremental updates or async queues if write contention emerges.
- Partition `reviews` by `created_at` or `restaurant_id` hash as volume reaches tens of millions of rows.

### API & Infrastructure
- Stateless horizontally autoscaled API containers behind a load balancer.
- Redis cache for filter metadata, popular discovery pages (30–60s TTL), and restaurant detail payloads (invalidated on review insert).
- Object storage + CDN with automatic WebP/AVIF resizing and lazy-loaded thumbnails for food photography.
- Async message queue for non-critical work (analytics, notifications, review moderation).

### Mobile App Evolution
- Keep cursor pagination and `FlatList` virtualization.
- Add stale-while-revalidate caching + offline persistence (`TanStack Query` backed by MMKV/SQLite).
- Retain 300ms debounce, `AbortController` cancellation, and image prefetching for visible cards.
- Add circuit-breaker/exponential backoff for transient outages and geo-bucketed queries if distance sort ships.

---

## 2. Security Hardening Roadmap (MVP vs Production)

| Area / Threat | MVP Control (Built Now) | Post-MVP Production Upgrade |
| --- | --- | --- |
| **SQL Injection** | 100% parameterized SQLite queries + `LIKE` escaping | Read-only DB role for discovery replicas + SAST checks |
| **Passwords** | `bcryptjs` (cost 10), min 8 / max 72 chars | Migrate to `argon2id` + breached-password check |
| **Tokens & Sessions** | `HS256` pinned JWT, `exp` enforced, `SecureStore` on native | Short-lived access tokens (15m) + rotated refresh tokens + revocation list; `httpOnly`, `Secure`, `SameSite=Lax` cookies on web |
| **Forged `userId` on Review** | Derived strictly from verified JWT `sub` | Unchanged (core invariant) |
| **Account Enumeration** | Generic `401 INVALID_CREDENTIALS` on login | Rate limiting + uniform timing on unknown email |
| **Input Validation** | Zod schemas on query/path/body; strict booleans | OpenAPI contract enforcement + automated fuzzing |
| **Spam / Bot Reviews** | Auth required + comment length cap + tiered IP rate limiting (`B-01`) | Redis-backed distributed limiter, email verification, CAPTCHA/device attestation, moderation queue |
| **Secrets & Ops** | `.env` git-ignored, fail-fast Zod env validator, safe logging | Cloud secret manager (AWS Secrets Manager / Doppler), log redaction pipeline, rotation, `npm audit` / Dependabot |
| **Headers & Transport** | `helmet`, explicit `CORS_ORIGIN`, `100kb` JSON limit | Enforce HTTPS/HSTS, strict CSP on web builds, WAF/CDN protection |

---

## 3. Risk Register & Common Pitfalls

| # | Pitfall | Impact | Detection | Mitigation |
| --- | --- | --- | --- | --- |
| 1 | `localhost` unreachable on Android Emulator / physical phone | Permanent network error | Fails on emulator/Expo Go | Use `10.0.2.2` (Android) or LAN IP (Expo Go); document in `README.md` |
| 2 | `Boolean("false") === true` query bug | `openNow=false` returns open spots | Filter test fails | Strict Zod enum `z.enum(["true", "false"])` |
| 3 | Duplicate or skipped rows across cursor pages | Inconsistent infinite scroll | Tie-breaking cursor test | Always enforce `id ASC` secondary tie-breaker & bind cursor to `sort`/`order`/`filterHash` |
| 4 | Race condition overwriting newer search results | UI flickers back to stale query | Rapid typing | Cancel previous request via `AbortController` |
| 5 | `fetch` hanging indefinitely | Infinite spinner on flaky Wi-Fi | Unreachable API test | 10s `AbortController` timeout in `apiClient.ts` |
| 6 | Trusting `userId` from review POST body | Critical impersonation bug | Security review + unit test | Derive `userId` exclusively from verified JWT `sub` |
| 7 | Committing `.env` or local `.sqlite` file | Secret leak / dirty repo | `git status` & `git ls-files` | Root `.gitignore` + `.env.example` only |
| 8 | Broken external image URLs | Blank grey cards | Visual review | Deterministic placeholders + local bundled fallback on `onError` |
| 9 | Rating/count drift after review submission | Detail disagrees with Discovery card | Submit review & go back | Transactional DB update + `restaurantSummary` response + sync callback |
| 10 | Missing `TOKEN_EXPIRED` recovery | User loses typed draft on expired JWT | Expired token test | Distinct `401 TOKEN_EXPIRED` code + preserve draft across `AuthModal` |
| 11 | Over-building bonus features too early | Unfinished core tests or docs | Schedule slip past 6h | Quarantine §4 bonuses until MVP, tests, and docs pass |

---

## 4. Optional Bonus Features (Strictly Post-MVP)

*MVP (`T-01`–`T-22`) is complete and verified green. These 5 bonus features are now scheduled one task at a time in [PLAN.md](PLAN.md) Milestone 7 (`B-00`–`B-05`) and specified as `FR-B1`–`FR-B5` in [SPEC.md](SPEC.md).*

1. **Cloud Deployment — Railway (`B-05` / `ADR-013`):** Live at `https://localbuka-restaurant-discovery-production.up.railway.app` (`backend/railway.json`, build `npm ci && npm run build`, start `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js`, `TRUST_PROXY=1`, `/api/v1/health`, `PORT=8080` Public Networking target). *Caveat:* ephemeral filesystems reset SQLite on restart/redeploy — production fix is managed Postgres.
2. **Offline Support — Cached Results (`B-03` / `ADR-011`):** Persist the last successful default page-1 discovery response via `@react-native-async-storage/async-storage` (`discoveryCache.ts`); show `"Showing cached results (offline)"` banner + relative timestamp + Retry when initial load fails with a network/timeout error.
3. **Distance Sort (`B-04` / `ADR-012`):** Populate deterministic Nigerian coords for all 55 seeded restaurants, compute Haversine distance (`backend/src/utils/geo.ts`), add `sort=distance` w/ strict `lat`/`lng`, and request foreground location via `expo-location` (`useUserLocation.ts`) with graceful permission-denied fallback.
4. **API Rate Limiting (`B-01` / `ADR-009`):** Add `express-rate-limit` (in-memory store) with tiered limits (strict `/auth/*`, moderate `POST /reviews`, generous `GET /restaurants*` & `/filters`, `/health` exempt), `TRUST_PROXY` env var, and uniform `429 RATE_LIMITED` envelope.
5. **Accessibility & WCAG Contrast Pass (`B-02` / `ADR-010`):** Zero-dependency audit of `tokens.ts` and all screens/components checking contrast (`>= 4.5:1` / `3:1`), roles/labels/hints/states, live regions, descriptive 1–5 star picker labels, `>= 44pt` touch targets, and dynamic font scaling.

---

## 5. Final Submission Checklist

- [ ] GitHub repository is **public** (or explicitly shared with reviewers).
- [x] `backend/` and `frontend/` are cleanly organized at repo root.
- [x] Zero `.env` files, secrets, or local `.sqlite` databases committed (`git ls-files` verified).
- [x] `README.md` setup commands verified via cold clone (`T-22`).
- [ ] Screenshots or 2–3 minute recording link accessible without login friction.
- [x] `docs/REFLECTION.md` completed with human-authored Questions 5 & 6.
- [ ] Reply sent within the 2-day submission window.
