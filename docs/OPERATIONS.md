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
| **Spam / Bot Reviews** | Auth required + comment length cap | IP/user rate limiting (Redis), email verification, CAPTCHA/device attestation, spam detection, moderation queue |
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

*Do NOT implement any item below until all MVP features, automated tests, and documentation are verified green.*

1. **Free-Tier Deployment:** Deploy backend to a free Node host (Render/Railway/Fly). *Caveat:* ephemeral filesystems reset SQLite on restart — run migrate+seed on boot or attach managed Postgres.
2. **Offline Support (Cached Results):** Persist the last successful page-1 discovery response in `AsyncStorage`/MMKV; show `"Showing cached results (offline)"` banner + Retry when network fails.
3. **Distance Sort:** Request foreground location via `expo-location`; degrade gracefully if denied. Compute Haversine distance against nullable `latitude`/`longitude` (PostGIS in production).
4. **API Rate Limiting:** Add `express-rate-limit` with tiered limits (strict `/auth/*`, moderate `POST /reviews`, generous `GET /restaurants`).
5. **Full Accessibility Audit:** VoiceOver/TalkBack sweep checking focus order, contrast (`>= 4.5:1`), dynamic font scaling, and descriptive labels on star picker and filter chips.

---

## 5. Final Submission Checklist

- [ ] GitHub repository is **public** (or explicitly shared with reviewers).
- [ ] `backend/` and `frontend/` are cleanly organized at repo root.
- [ ] Zero `.env` files, secrets, or local `.sqlite` databases committed (`git ls-files` verified).
- [ ] `README.md` setup commands verified via cold clone (`T-22`).
- [ ] Screenshots or 2–3 minute recording link accessible without login friction.
- [ ] `docs/REFLECTION.md` completed with human-authored Questions 5 & 6.
- [ ] Reply sent within the 2-day submission window.
