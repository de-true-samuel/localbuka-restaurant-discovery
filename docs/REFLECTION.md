# Written Reflection — LocalBuka Restaurant Discovery

> **Target Length:** 1–2 pages  
> **Note:** Sections 1–4 reflect the documented architecture and engineering trade-offs. Sections 5 and 6 are intentionally left as templates for the author to fill in honestly after implementation.

---

## 1. Overall Approach & Key Decisions

The LocalBuka Restaurant Discovery feature is structured as a decoupled full-stack application with strict TypeScript (`strict: true`) across both `backend/` (Node.js + Express + SQLite via `better-sqlite3`) and `frontend/` (React Native Expo managed workflow + React Navigation). Key architectural choices:

- **Strict layered backend boundaries:** Routes bind middleware and paths; controllers validate HTTP inputs with Zod and invoke one service method; services handle orchestration, cursor encoding, hashing, and JWT lifecycle; repositories encapsulate parameterized SQLite queries, transactions, and `snake_case` → `camelCase` DTO mapping so raw database rows never leak into API responses.
- **Normalized schema with derived aggregates:** Many-to-many join tables (`restaurant_cuisines`, `restaurant_dietary_options`) replace JSON strings for accurate indexed filtering and clean PostgreSQL portability. `restaurants.rating` and `restaurants.review_count` are recomputed atomically inside a single SQLite transaction whenever a review is inserted.
- **Keyset cursor pagination:** Opaque Base64URL cursors bound to `{ sort, order, value, id, filterHash }` with an `id ASC` tie-breaker prevent skipped or duplicated rows across tied ratings/delivery times and avoid deep `OFFSET` scans and redundant `COUNT(*)` calls.
- **Resilient mobile UX:** The frontend pairs a 300ms debounced search with `AbortController` cancellation, draft-vs-apply filter modals, removable active chips, virtualized `FlatList` infinite scroll with page-2+ error retention, 10-second request timeouts, cross-screen rating sync, and draft preservation across unauthenticated and `401 TOKEN_EXPIRED` flows.

---

## 2. Scaling (50 → 1,000,000 Restaurants & 100,000 DAU)

- **What changes first:** Migrate off SQLite and leading-wildcard `LIKE '%term%'` scans to **Managed PostgreSQL** (connection pooling via PgBouncer + read replicas for >95% read traffic) paired with a **dedicated search index** (Meilisearch / Typesense / OpenSearch) and **Redis** hot-query caching.
- **Search evolution:** Start with PostgreSQL `pg_trgm` GIN indexes and weighted `tsvector` FTS (1k–50k rows), then move to a dedicated search engine (100k–1M+) supporting typo tolerance, faceted counts, geo-distance boosting, and Nigerian culinary synonyms (e.g., `"suya"` ↔ `"grill"`, `"swallow"` ↔ `"amala"` / `"eba"` / `"pounded yam"`).
- **Data & infrastructure:** Add composite/partial indexes (e.g., `(rating DESC, id ASC) WHERE is_open_now = true`), shift high-contention review aggregate updates to incremental or async queues, partition `reviews` as volume climbs, autoscale stateless API containers behind a load balancer, and serve food photography via object storage + CDN (WebP/AVIF).
- **Mobile client:** Preserve cursor pagination, `FlatList` virtualization, debouncing, and request cancellation; add stale-while-revalidate caching (`TanStack Query` + MMKV/SQLite), image prefetching, and backoff retries.

---

## 3. Security Risks & Mitigations

| Risk | MVP Mitigation | Production Upgrade |
| --- | --- | --- |
| SQL / wildcard injection | 100% parameterized queries + escaped `\`, `%`, `_` with `ESCAPE '\'` | Read-only DB role for replicas + SAST |
| Weak password handling | `bcryptjs` (cost 10), 8–72 char cap preventing bcrypt truncation DoS | `argon2id` + breached-password checks |
| Review identity spoofing | `userId` derived exclusively from verified JWT `sub` | Unchanged (core invariant) |
| Account enumeration | Identical generic `401 INVALID_CREDENTIALS` on wrong password or unknown email | Rate limiting + uniform response timing |
| Token theft / expiry | Explicit `HS256` pinning, `exp` enforcement, distinct `TOKEN_EXPIRED`, `expo-secure-store` on native | 15m access tokens + rotated refresh tokens + revocation; `httpOnly` `Secure` cookies on web |
| Review spam / abuse | Auth required + length caps | Redis IP/user rate limiting, email verification, moderation queue |
| Secret exposure | `.env` git-ignored, fail-fast Zod env validator (>= 32 char `JWT_SECRET`), safe logging | Cloud secret manager, automated rotation, log redaction, `npm audit` / Dependabot |

---

## 4. Trade-offs & Future Improvements

- **SQLite vs PostgreSQL:** Chosen for zero-cost, Docker-free local setup and fast isolated tests; trade-off is single-writer locking and no native FTS/PostGIS out of the box.
- **Static `is_open_now` boolean vs live schedule:** Ensures deterministic tests and demos regardless of reviewer timezone; production should store structured opening hours in WAT (`Africa/Lagos`).
- **Multiple reviews per user per restaurant:** Simplifies repeated live demo testing; production should enforce edit-or-limit policies plus rate limiting to deter spam.
- **`bcryptjs` vs `argon2id`:** Pure JS avoids native build failures across Windows/macOS/Linux within a 6–8h budget; `argon2id` is stronger for production.
- **Web token storage fallback:** `localStorage` is used only when `Platform.OS === 'web'`; production web apps should migrate to `httpOnly`, `Secure`, `SameSite=Lax` cookies.
- **Deferred items:** Cloud deployment, offline cached page-1 results, GPS distance sort, rate limiting, and a full VoiceOver/TalkBack audit remain quarantined as post-MVP improvements.

---

## 5. Cross-Layer Debugging Story *(Author to Complete)*

> `[TEMPLATE: Replace with a real bug you personally debugged spanning frontend and backend. Include: (a) symptom observed, (b) hypothesis formed, (c) tools used to isolate it (logs/network tab/tests), (d) root cause, and (e) fix applied.]`

---

## 6. AI Tool Usage Disclosure *(Author to Complete)*

> `[TEMPLATE: Briefly explain which tools you used, which parts they assisted with, and confirm you reviewed, ran, and can explain every line submitted.]`
