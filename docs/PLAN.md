# PLAN: LocalBuka Restaurant Discovery

> **Phase:** 3 — Vertical-Slice Plan & Traceability  
> **Previous:** [ARCHITECTURE.md](ARCHITECTURE.md) | **Status Log:** [PROGRESS.md](PROGRESS.md) | **Testing:** [TESTING.md](TESTING.md)

This plan uses **vertical slices** starting with a **walking skeleton** so an end-to-end running path exists early. Each task is sized to **15–45 minutes** of focused work touching a small, reviewable set of files.

---

## 1. Milestones Overview

| Milestone | Theme | Tasks | Time Budget |
| --- | --- | --- | --- |
| **M1** | Walking Skeleton (backend config, SQLite schema, Express `/health` w/ real DB ping, Expo Go app pings `/health`) | `T-01`–`T-04` | 0:00–0:45 |
| **M2** | Data Layer & First Vertical Slice (seed 55 restaurants + 8 local assets, list API + Discovery list) | `T-05a`–`T-07` | 0:45–2:15 |
| **M3** | Full Discovery (filters metadata, search, combinable filters, sort, cursor pagination, TDD tests, UI controls) | `T-08`–`T-12` | 2:15–4:00 |
| **M4** | Auth, Detail & Reviews (detail/reviews API, signup/login/me, AuthModal, ReviewForm + sync + TDD tests) | `T-13`–`T-18` | 4:00–5:45 |
| **M5** | Regression Sweep & Physical Phone (Expo Go) Verification | `T-19`–`T-20` | 5:45–6:45 |
| **M6** | Final Documentation, Screenshots/Video & Cold-Clone Verification | `T-21`–`T-22` | 6:45–8:00 |
| **M7** | Post-MVP Bonus Features (Rate Limiting, A11y, Offline Cache, Distance Sort, Railway Deploy) | `B-00`–`B-05` | Post-MVP |

---

## 2. Task Definitions

### Milestone 1: Walking Skeleton

#### `T-01`: Backend Package & Config Scaffold *(Done)*
- **Implements:** `NFR-2`, `NFR-4`, `NFR-5`
- **Depends on:** None
- **Goal:** Initialize `backend/` TypeScript + Express + Jest project with Zod env validation and error utilities.
- **Files likely touched:** `backend/package.json`, `backend/package-lock.json`, `backend/tsconfig.json`, `backend/jest.config.ts`, `backend/src/config/env.ts`, `backend/src/utils/errors.ts`, `backend/src/utils/logger.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §2–3 & §6. Fails fast if `JWT_SECRET` < 32 chars in dev/prod.
- **Acceptance:**
  - `tsc --noEmit` passes with `strict: true`.
  - Missing/short `JWT_SECRET` exits with a clear error message.
  - Scripts exist: `dev`, `build`, `typecheck`, `test`, `migrate`, `seed` (optional lightweight `lint` / ESLint config recommended if time allows within the 6–8h budget).
- **Out of scope:** DB schema, routes, frontend.
- **How to verify:** `cd backend && npm run typecheck`

#### `T-02`: SQLite Connection, Canonical Schema & Migration Script *(Done)*
- **Implements:** `FR-1`, `NFR-10`
- **Depends on:** `T-01`
- **Goal:** Add `better-sqlite3` singleton (`WAL`, `foreign_keys = ON`), `schema.sql`, `migrate.ts`, and `tests/helpers/testDb.ts` (isolated `:memory:`/temp DB helper).
- **Files likely touched:** `backend/src/db/connection.ts`, `backend/src/db/schema.sql`, `backend/src/db/migrate.ts`, `backend/tests/helpers/testDb.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.2.
- **Acceptance:**
  - `npm run migrate` succeeds twice idempotently.
  - All 7 tables, `CHECK` constraints, foreign keys, and 8 indexes exist.
  - `testDb.ts` spins up a clean isolated DB per test suite.
- **Out of scope:** Seed data, Express routes.
- **How to verify:** `cd backend && npm run migrate && npm run migrate`

#### `T-03`: Backend Express App, Middleware Pipeline & Real `/health` *(Done)*
- **Implements:** `FR-2`, `FR-10`, `NFR-4`
- **Depends on:** `T-02`
- **Goal:** Build `app.ts` (exported for Supertest without `app.listen`), `server.ts`, middleware order (`requestId`, `helmet`, `cors`, `json 100kb`, routes, 404, global error handler), and `GET /api/v1/health` wired directly to a real SQLite ping (zero temporary stubs).
- **Files likely touched:** `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/middleware/requestId.ts`, `backend/src/middleware/errorHandler.ts`, `backend/src/routes/health.routes.ts`, `backend/src/controllers/health.controller.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.2 & §6.3.
- **Acceptance:**
  - `GET /api/v1/health` returns `200` with `database: "connected"` (and `503` on DB failure).
  - Unknown route returns `404 { error: { code: "NOT_FOUND", ... } }`.
  - Malformed JSON returns `400 { error: { code: "INVALID_JSON", ... } }`.
- **Out of scope:** Restaurant or auth routes.
- **How to verify:** Start server and `curl http://localhost:4000/api/v1/health`.

#### `T-04`: Frontend Expo Scaffold & `apiClient` Skeleton (Physical Phone + Expo Go) *(Done)*
- **Implements:** `NFR-5`, `NFR-6`, `NFR-9`
- **Depends on:** `T-03`
- **Goal:** Initialize Expo + TypeScript (`strict: true`) + React Navigation Native Stack + `apiClient` (10s `AbortController` timeout + typed `AppApiError`) + theme tokens + minimal Discovery shell verifying connectivity to `/health` from **Physical Phone + Expo Go** (`http://<HOST_LAN_IP>:4000/api/v1`, `OQ-1`).
- **Files likely touched:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/tsconfig.json`, `frontend/app.json`, `frontend/jest.config.js`, `frontend/App.tsx`, `frontend/src/config/env.ts`, `frontend/src/services/apiClient.ts`, `frontend/src/types/api.ts`, `frontend/src/theme/tokens.ts`, `frontend/src/navigation/RootNavigator.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §3.2 & §8.
- **Acceptance:**
  - `tsc --noEmit` passes in `frontend/`.
  - `apiClient` parses `{ error: { code, message, fieldErrors } }` and aborts after 10s.
  - App opens cleanly in Expo Go on physical phone and reaches `/api/v1/health` over host LAN IP.
- **Out of scope:** Full Discovery UI, Auth, Detail screen.
- **How to verify:** `cd frontend && npm run typecheck && npx expo start`

---

### Milestone 2: Data Layer & First Vertical Slice

#### `T-05a`: Seed Catalog Fixtures (55 Nigerian Restaurants) *(Done)*
- **Implements:** `FR-1`
- **Depends on:** `T-02`
- **Goal:** Author clean deterministic seed dataset (`seedData.ts`) containing 55 realistic Nigerian restaurants across all 4 price tiers, 7 required cuisines (>= 6 each), 6 dietary options, deliberate ties (`rating`, `delivery_time_minutes`, `price_tier`), >= 3 zero-review restaurants, >= 3 description-only keyword restaurants, and `asset://<slug>` image keys (`OQ-2`).
- **Files likely touched:** `backend/src/db/seedData.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.4.
- **Acceptance:** Dataset satisfies every count, distribution, tie, and keyword rule in `FR-1`.
- **Out of scope:** DB insertion runner, hashing, API endpoints.
- **How to verify:** `cd backend && npm run typecheck`

#### `T-05b`: Idempotent Seed Runner & Local-Dev Reviewer Accounts *(Done)*
- **Implements:** `FR-1`, `NFR-1`, `NFR-4`
- **Depends on:** `T-05a`
- **Goal:** Implement `backend/src/db/seed.ts` to idempotently insert cuisines, dietary options, 55 restaurants, join mappings, 3 `bcryptjs`-hashed reviewer accounts (including `demo@localbuka.test` with password from `env.DEMO_USER_PASSWORD`, `OQ-8`), and reviews inside a transaction, then recompute exact `rating` and `review_count` aggregates.
- **Files likely touched:** `backend/src/db/seed.ts`, `backend/src/config/env.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.4.
- **Acceptance:**
  - Running `npm run seed` twice yields exactly 55 restaurants with zero duplicates.
  - `restaurants.rating` & `restaurants.review_count` match actual `reviews` rows.
  - Reviewer `password_hash` is bcrypt-hashed, never plaintext; `DEMO_USER_PASSWORD` is never hardcoded.
- **Out of scope:** API endpoints, UI.
- **How to verify:** Run `npm run seed` twice and inspect table counts via Node/SQLite one-liner.

#### `T-06`: Restaurants Repository & Basic List API Slice *(Done)*
- **Implements:** `FR-6`, `NFR-3`
- **Depends on:** `T-05b`
- **Goal:** Implement `restaurants.repo.ts` (`snake_case` → `camelCase` mapper), `restaurants.service.ts`, `restaurants.controller.ts`, `restaurants.routes.ts`, and `GET /api/v1/restaurants` returning real paginated rows (default sort `rating DESC, id ASC`, `limit=12`).
- **Files likely touched:** `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`, `backend/src/controllers/restaurants.controller.ts`, `backend/src/routes/restaurants.routes.ts`, `backend/src/types/api.ts`, `backend/src/app.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.4.
- **Acceptance:**
  - Returns `{ data: [...], pageInfo: { nextCursor, hasMore, limit } }` in strict `camelCase`.
  - Zero raw DB rows leaked to HTTP responses.
- **Out of scope:** Advanced filters, search, cursor validation (added in `T-08`–`T-09`).
- **How to verify:** `curl "http://localhost:4000/api/v1/restaurants?limit=12"`

#### `T-07`: Basic Frontend Discovery List & Local Category Image Resolver *(Done)*
- **Implements:** `FR-12`, `NFR-8`
- **Depends on:** `T-04`, `T-06`
- **Goal:** Add the 8 locally bundled category image assets (`nigerian.png`, `suya-and-grill.png`, `swallow.png`, `pepper-soup.png`, `jollof.png`, `continental.png`, `desserts.png`, `default.png` — `OQ-2`) + `resolveRestaurantImage()`, and render live restaurants from `GET /api/v1/restaurants` in `DiscoveryScreen` using `RestaurantList`, `RestaurantCard` (`"New"` badge for 0 reviews), and `StateViews` (`LoadingView`, `EmptyView`, `ErrorView`).
- **Files likely touched:** `frontend/assets/*.png`, `frontend/src/utils/images.ts`, `frontend/src/services/restaurantsApi.ts`, `frontend/src/utils/format.ts`, `frontend/src/components/StateViews.tsx`, `frontend/src/components/RestaurantCard.tsx`, `frontend/src/components/RestaurantList.tsx`, `frontend/src/screens/DiscoveryScreen.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.4, §8.2 & §8.4.
- **Acceptance:**
  - Initial load shows `LoadingView` → real API cards (zero mock arrays).
  - Unreachable backend shows `ErrorView` with working `Retry`.
  - Unknown `asset://` key or `onError` falls back cleanly to `default.png`.
- **Out of scope:** Search, filters, sorting, infinite scroll.
- **How to verify:** Launch app in Expo Go against live backend, then stop backend and verify `ErrorView` + `Retry`.

---

### Milestone 3: Full Discovery (Search, Filters, Sort, Pagination)

#### `T-08`: Filter Metadata Endpoint (`GET /api/v1/filters`) & Zod Query Validation *(Done)*
- **Implements:** `FR-3`, `FR-4`, `FR-5`, `FR-10`
- **Depends on:** `T-06`
- **Goal:** Add `GET /api/v1/filters` plus strict Zod query validation for `q`, `cuisine`, `priceTier`, `minRating`, `dietary`, `openNow`, `sort`, `order`, `limit`, `cursor`.
- **Files likely touched:** `backend/src/validators/restaurants.schema.ts`, `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`, `backend/src/controllers/restaurants.controller.ts`, `backend/src/routes/restaurants.routes.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.3 & §5.4. Rejects `openNow=maybe`, `openNow=1`, `minRating=""`, `priceTier=5`, `limit=999`, `q.length > 100` with `400 VALIDATION_ERROR`.
- **Acceptance:**
  - `GET /api/v1/filters` returns DB cuisines, dietary options, and Naira price tiers.
  - All invalid query inputs return `400` with `fieldErrors`.
- **Out of scope:** Frontend filter UI.
- **How to verify:** Test valid & invalid query strings via `curl`.

#### `T-09`: Full Search, Combined Filtering, Sorting & Keyset Cursor Engine *(TDD — Done)*
- **Implements:** `FR-4`, `FR-5`, `FR-6`, `NFR-3`, `NFR-7`
- **Depends on:** `T-08`
- **Goal:** Write failing `backend/tests/restaurants.test.ts` cases first (3-field search, wildcard escape, combined filters, strict `openNow`, canonical `filterHash`, all 6 sort/order pairs including `rating ASC` w/ `0.0`, tie-broken cursor traversal, invalid cursor), then implement `utils/cursor.ts`, repository query builder, and service orchestration until green.
- **Files likely touched:** `backend/tests/restaurants.test.ts`, `backend/src/utils/cursor.ts`, `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.4 & §5.4.1, [ADR-003](decisions/ADR-003-cursor-based-keyset-pagination.md), [ADR-008](decisions/ADR-008-search-escape-and-filter-boolean-semantics.md).
- **Acceptance:**
  - Wildcard `q=%` does not dump all rows.
  - Traversing all pages with `limit=5` across tied ratings returns zero duplicates and zero skipped rows.
  - `?cuisine=jollof,swallow` and `?cuisine=swallow,jollof` produce identical `filterHash`.
  - Tampered/mismatched cursor returns `400 INVALID_CURSOR`.
- **Out of scope:** Frontend hooks/UI.
- **How to verify:** `cd backend && npm test -- restaurants`

#### `T-10`: Frontend `useDebounce` *(TDD — Done)*, `queryParams`, `useFilterOptions` & `useRestaurantsDiscovery`
- **Implements:** `FR-11`, `FR-12`, `NFR-6`
- **Depends on:** `T-07`, `T-09`
- **Goal:** Write failing `frontend/__tests__/useDebounce.test.ts` first, then build discovery state hook with 300ms debounce, `AbortController` request cancellation, `isFetchingNextRef` pagination lock, `id`-based deduplication, pull-to-refresh, and page-2+ error retention.
- **Files likely touched:** `frontend/__tests__/useDebounce.test.ts`, `frontend/src/hooks/useDebounce.ts`, `frontend/src/hooks/useFilterOptions.ts`, `frontend/src/hooks/useRestaurantsDiscovery.ts`, `frontend/src/utils/queryParams.ts`, `frontend/src/services/restaurantsApi.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.3 & §8.5.
- **Acceptance:**
  - `useDebounce.test.ts` passes with `jest.useFakeTimers()`.
  - Rapid search typing aborts stale requests and resets cursor to `null`.
  - Page 2+ error keeps page 1 items visible.
- **Out of scope:** Filter modal/chips components.
- **How to verify:** `cd frontend && npm test -- useDebounce`

#### `T-11`: Discovery Search Header, Filter Controls, Modal & Active Chips *(Done)*
- **Implements:** `FR-11`, `NFR-8`
- **Depends on:** `T-10`
- **Goal:** Build `SearchHeader`, `FilterControlsBar`, `FilterModal` (draft-vs-apply + Reset/Apply), and `ActiveFilterChips` (removable chips + Clear All) with baseline accessibility labels.
- **Files likely touched:** `frontend/src/components/SearchHeader.tsx`, `frontend/src/components/FilterControlsBar.tsx`, `frontend/src/components/FilterModal.tsx`, `frontend/src/components/ActiveFilterChips.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.2 & §8.4.
- **Acceptance:**
  - Edits inside `FilterModal` do not trigger API requests until `Apply`.
  - Removing one chip or tapping `Clear all` immediately updates list.
  - Touch targets >= 44pt.
- **Out of scope:** Detail screen, Auth.
- **How to verify:** Manual walkthrough of search, modal apply/cancel, chip removal, sort switching.

#### `T-12`: Wire Complete Discovery Screen + `DiscoveryScreen.test.tsx` *(TDD — Done)*
- **Implements:** `FR-11`, `FR-12`
- **Depends on:** `T-11`
- **Goal:** Write failing `frontend/__tests__/DiscoveryScreen.test.tsx` (loading, empty + Clear All Filters, error + Retry) first, then connect `useRestaurantsDiscovery` and `useFilterOptions` into `DiscoveryScreen` with `onEndReached`, `RefreshControl`, and pagination retry footer.
- **Files likely touched:** `frontend/__tests__/DiscoveryScreen.test.tsx`, `frontend/src/screens/DiscoveryScreen.tsx`, `frontend/src/components/RestaurantList.tsx`
- **Acceptance:**
  - `DiscoveryScreen.test.tsx` passes.
  - Scrolling loads pages cleanly with zero duplicate keys; pull-to-refresh preserves current list until fresh page 1 replaces it.
- **Out of scope:** Detail screen, auth.
- **How to verify:** `cd frontend && npm test -- DiscoveryScreen` + manual scroll/refresh/offline check in Expo Go.

---

### Milestone 4: Auth, Detail Screen & Reviews

#### `T-13`: Backend Restaurant Detail & Paginated Reviews Read Endpoints *(Done)*
- **Implements:** `FR-7`, `NFR-3`
- **Depends on:** `T-06`
- **Goal:** Implement `GET /api/v1/restaurants/:id` and `GET /api/v1/restaurants/:id/reviews` (newest first, cursor-paginated, public author projection `{ id, displayName }` only).
- **Files likely touched:** `backend/src/repositories/reviews.repo.ts`, `backend/src/controllers/reviews.controller.ts`, `backend/src/controllers/restaurants.controller.ts`, `backend/src/routes/restaurants.routes.ts`, `backend/src/validators/restaurants.schema.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.5 & §5.6.
- **Acceptance:**
  - `/restaurants/abc` returns `400 VALIDATION_ERROR`; `/restaurants/999999` returns `404 RESTAURANT_NOT_FOUND`.
  - Reviews never expose `email` or `passwordHash`.
- **Out of scope:** Posting reviews, auth.
- **How to verify:** `curl` valid, missing, invalid ID, and 0-review restaurant.

#### `T-14a`: Backend Users Repo, Auth Service & Zod Schemas *(Done)*
- **Implements:** `FR-8`, `NFR-1`, `NFR-2`
- **Depends on:** `T-02`
- **Goal:** Implement `users.repo.ts`, `auth.service.ts` (`bcryptjs` cost 10, `HS256` pinned JWT), and `auth.schema.ts` (`displayName` trimmed *before* `2..60` check, `email` trimmed/lowercased, password `8..72`).
- **Files likely touched:** `backend/src/repositories/users.repo.ts`, `backend/src/services/auth.service.ts`, `backend/src/validators/auth.schema.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.7–5.8 & §7.
- **Acceptance:** `tsc --noEmit` passes; password hashing & `HS256` pinning verified.
- **Out of scope:** Express routes/middleware, frontend modal.
- **How to verify:** `cd backend && npm run typecheck`

#### `T-14b`: Backend Auth Routes, `requireAuth` Middleware & `auth.test.ts` *(TDD — Done)*
- **Implements:** `FR-8`, `NFR-1`, `NFR-2`, `NFR-4`
- **Depends on:** `T-14a`, `T-03`
- **Goal:** Write failing `backend/tests/auth.test.ts` first, then wire `auth.controller.ts`, `auth.routes.ts`, `middleware/auth.ts` (`UNAUTHORIZED` vs `TOKEN_EXPIRED`), and `types/express.d.ts` into `app.ts`.
- **Files likely touched:** `backend/tests/auth.test.ts`, `backend/src/controllers/auth.controller.ts`, `backend/src/routes/auth.routes.ts`, `backend/src/middleware/auth.ts`, `backend/src/types/express.d.ts`, `backend/src/app.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.7–5.9 & §7.
- **Acceptance:**
  - Duplicate email (any casing) returns `409 EMAIL_ALREADY_EXISTS`.
  - Unknown email and wrong password return identical `401 INVALID_CREDENTIALS`.
  - Expired JWT returns `401 TOKEN_EXPIRED`.
  - `cd backend && npm test -- auth` passes.
- **Out of scope:** Frontend auth modal.
- **How to verify:** `cd backend && npm test -- auth`

#### `T-15`: Backend Authenticated Review Submission (`POST /restaurants/:id/reviews`) *(TDD — Done)*
- **Implements:** `FR-9`, `NFR-3`
- **Depends on:** `T-13`, `T-14b`
- **Goal:** Write failing `backend/tests/reviews.test.ts` first (including unauthenticated, expired JWT, spoofed `userId`, invalid rating/comment, unknown restaurant, atomic aggregate update, and public author privacy on `GET /reviews`), then implement `reviews.schema.ts`, `reviews.repo.ts`, `reviews.service.ts`, and `reviews.controller.ts`.
- **Files likely touched:** `backend/tests/reviews.test.ts`, `backend/src/validators/reviews.schema.ts`, `backend/src/repositories/reviews.repo.ts`, `backend/src/services/reviews.service.ts`, `backend/src/controllers/reviews.controller.ts`, `backend/src/routes/restaurants.routes.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.3 & §5.10.
- **Acceptance:**
  - `review.author.id` strictly matches JWT `sub` even if body sends another `userId`.
  - Restaurant `rating` & `review_count` update atomically.
  - Nonexistent restaurant returns `404 RESTAURANT_NOT_FOUND`.
  - `cd backend && npm test -- reviews` passes.
- **Out of scope:** Frontend form.
- **How to verify:** `cd backend && npm test -- reviews`

#### `T-16`: Frontend `tokenStorage`, `AuthContext` & `AuthModalScreen` *(Done)*
- **Implements:** `FR-15`, `NFR-2`, `NFR-8`
- **Depends on:** `T-04`, `T-14b`
- **Goal:** Implement `tokenStorage.ts` (`expo-secure-store` native, `localStorage` web only), `authApi.ts`, `AuthContext.tsx` (mount restore via `/auth/me`, silent `401` clear, `handleUnauthorized()`), and `AuthModalScreen.tsx` (login/signup toggle, reason banner).
- **Files likely touched:** `frontend/src/services/tokenStorage.ts`, `frontend/src/services/authApi.ts`, `frontend/src/context/AuthContext.tsx`, `frontend/src/screens/AuthModalScreen.tsx`, `frontend/src/navigation/RootNavigator.tsx`, `frontend/src/components/SearchHeader.tsx`, `frontend/App.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §7 & §8.1.
- **Acceptance:**
  - App restores valid session on reload; clears invalid/expired token silently.
  - AuthModal displays `"Your session has expired. Please log in again."` when opened with `reason: 'session_expired'`.
- **Out of scope:** Review submission UI.
- **How to verify:** Sign up, reload app, verify persistence, log out, log in (in Expo Go).

#### `T-17`: Frontend `RestaurantDetailScreen`, `ReviewList` & `useRestaurantDetail` *(Done)*
- **Implements:** `FR-13`, `NFR-8`
- **Depends on:** `T-12`, `T-13`
- **Goal:** Implement `useRestaurantDetail(restaurantId)`, `ReviewList` (independent loading/empty/error states), and `RestaurantDetailScreen` displaying full metadata, hero image fallback, badges, and reviews.
- **Files likely touched:** `frontend/src/hooks/useRestaurantDetail.ts`, `frontend/src/components/ReviewList.tsx`, `frontend/src/screens/RestaurantDetailScreen.tsx`, `frontend/src/navigation/RootNavigator.tsx`, `frontend/src/services/restaurantsApi.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.2 & §8.4.
- **Acceptance:**
  - Tapping a Discovery card opens Detail screen with real metadata and reviews.
  - Zero-review restaurant displays `"New"` and friendly empty reviews message.
- **Out of scope:** Review creation form (added in `T-18`).
- **How to verify:** Navigate from Discovery to both reviewed and 0-review restaurants.

#### `T-18`: Frontend `ReviewForm`, Draft Preservation, Sync & `ReviewForm.test.tsx` *(TDD — Done)*
- **Implements:** `FR-13`, `FR-14`, `NFR-8`
- **Depends on:** `T-15`, `T-16`, `T-17`
- **Goal:** Write failing `frontend/__tests__/ReviewForm.test.tsx` (inline validation without API call, `401 TOKEN_EXPIRED` preserving draft) first, then implement `ReviewForm` (1–5 star picker, `0/1000` counter, double-submit guard, `KeyboardAvoidingView`, draft preservation across `AuthModal`), prepend review on `201`, and sync updated `rating`/`reviewCount` back to `DiscoveryScreen` without resetting scroll position.
- **Files likely touched:** `frontend/__tests__/ReviewForm.test.tsx`, `frontend/src/components/ReviewForm.tsx`, `frontend/src/screens/RestaurantDetailScreen.tsx`, `frontend/src/hooks/useRestaurantDetail.ts`, `frontend/src/screens/DiscoveryScreen.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.3 & §8.5.
- **Acceptance:**
  - `ReviewForm.test.tsx` passes.
  - `401 TOKEN_EXPIRED` opens AuthModal while preserving typed draft.
  - After `201`, review appears immediately and Discovery card reflects new rating/count.
- **Out of scope:** Bonus features.
- **How to verify:** `cd frontend && npm test -- ReviewForm` + end-to-end review flow in Expo Go.

---

### Milestone 5: Regression Sweep & Physical Phone Verification

#### `T-19`: Backend Full Regression & Edge-Case Audit *(Done)*
- **Implements:** `FR-1`..`FR-10`, `NFR-1`..`NFR-4`
- **Depends on:** `T-09`, `T-15`
- **Goal:** Fill any remaining gaps against [TESTING.md](TESTING.md) §2 (e.g., `health`, `filters`, `reviews` cursor tamper, `400 INVALID_JSON`, `404 NOT_FOUND`) and verify clean run across isolated `:memory:`/temp SQLite DBs.
- **Files likely touched:** `backend/tests/restaurants.test.ts`, `backend/tests/auth.test.ts`, `backend/tests/reviews.test.ts`
- **Acceptance:** Full `cd backend && npm test && npm run typecheck` passes green.
- **Out of scope:** Production load tests.
- **How to verify:** `cd backend && npm test && npm run typecheck`

#### `T-20`: Frontend Regression Sweep & Physical Phone (Expo Go) Smoke Test *(Done)*
- **Implements:** `FR-11`..`FR-15`, `NFR-5`, `NFR-6`, `NFR-9`
- **Depends on:** `T-18`
- **Goal:** Verify full `frontend/` test suite passes and execute the complete 10-step manual smoke test from [TESTING.md](TESTING.md) §4 on **Physical Phone + Expo Go** over host LAN IP (`OQ-1`).
- **Files likely touched:** `frontend/__tests__/*.test.*` (if any gaps found)
- **Acceptance:** `npm test` and `npm run typecheck` pass green; all 10 smoke test steps verified on device.
- **Out of scope:** E2E Detox/Playwright suite.
- **How to verify:** `cd frontend && npm test && npm run typecheck` + on-device walkthrough.

---

### Milestone 6: Final Documentation & Cold-Clone Verification

#### `T-21`: Finalize `README.md` (Screenshots, Video, `curl`, Demo Account) & `REFLECTION.md` *(Done)*
- **Implements:** Deliverables (Assessment 15%)
- **Depends on:** `T-19`, `T-20`
- **Goal:** Capture and embed **4–6 crisp screenshots** directly in `README.md` (Discovery, Active Filter Chips, Empty/Error Retry state, Detail + Reviews, Submit Review/Auth) plus a link to a **2–3 minute Loom/unlisted screen recording** right below them (`OQ-3`). Populate verified `curl` examples (and optional `docs/postman_collection.json` per `OQ-7`) and local-dev fixture `demo@localbuka.test` note (`OQ-8`). Prompt human author to complete `REFLECTION.md` Q5 & Q6.
- **Files likely touched:** `README.md`, `docs/screenshots/`, `docs/REFLECTION.md`, optional `docs/postman_collection.json`
- **Acceptance:** All 4–6 screenshots render cleanly on GitHub; video link accessible without login friction; zero committed `.env` or `.sqlite` files.
- **How to verify:** Check `git ls-files` and preview rendered Markdown links.

#### `T-22`: Cold-Clone Verification *(Done)*
- **Implements:** `NFR-4`, `NFR-5`, Deliverables
- **Depends on:** `T-21`
- **Goal:** Clone the repo into a fresh directory and execute every setup, migrate, seed, test, and run command verbatim from `README.md`.
- **Acceptance:** Every command works without undocumented steps; final submission checklist in [OPERATIONS.md](OPERATIONS.md) §5 passes 100%.
- **How to verify:** Clean clone run + manual smoke test spot-check.

---

### Milestone 7: Post-MVP Bonus Features (`B-00`–`B-05`)

*All MVP tasks (`T-01`–`T-22`) are complete and verified. Bonus tasks execute strictly one at a time with a pre-code check before each task.*

#### `B-00`: Bonus Documentation, Specs & ADRs *(Done)*
- **Implements:** Planning & Architecture for `FR-B1`–`FR-B5`
- **Depends on:** `T-22`
- **Goal:** Document requirements (`FR-B1`–`FR-B5`), API/schema/cache/geo/deploy contracts, bonus test matrices, task definitions, traceability rows, and `ADR-009`–`ADR-013` before writing any bonus code.
- **Files touched:** `docs/{PROBLEM,SPEC,ARCHITECTURE,PLAN,TESTING,OPERATIONS,PROGRESS}.md`, `docs/decisions/README.md`, `docs/decisions/ADR-009..013-*.md`
- **Acceptance:** Docs consistent across all requirements and decisions; zero code or dependency changes; sample JSON responses deferred to `B-05` so every example comes from live output.

#### `B-01`: Tiered API Rate Limiting (`express-rate-limit`) *(Done)*
- **Implements:** `FR-B1`
- **Depends on:** `B-00`
- **Goal:** Install `express-rate-limit` (compatible w/ Express `5.3.0`), add `TRUST_PROXY` env var (default `false`), create `backend/src/middleware/rateLimit.ts`, wire tiered limiters in `app.ts` (exempt `/health`; configurable via `createApp` options so existing tests stay unaffected), and return uniform `429 RATE_LIMITED` envelopes with `RateLimit-*` / `Retry-After` headers.
- **Files likely touched:** `backend/package.json`, `backend/package-lock.json`, `backend/.env.example`, `backend/src/config/env.ts`, `backend/src/middleware/rateLimit.ts`, `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/utils/errors.ts`, `backend/tests/rateLimit.test.ts`
- **Acceptance:** Strict `/auth/*`, moderate `POST /reviews`, generous `GET /restaurants*` & `/filters`, `/health` exempt, uniform `429`, `TRUST_PROXY` verified, all backend suites green.

#### `B-02`: Accessibility & WCAG Contrast Pass (Zero New Dependencies) *(Done)*
- **Implements:** `FR-B2`
- **Depends on:** `B-00`
- **Goal:** Audit `frontend/src/theme/tokens.ts` and all screens/components for WCAG contrast (`>= 4.5:1` normal / `>= 3:1` large), `accessibilityRole`/`accessibilityLabel`/`accessibilityHint`/`accessibilityState`, `accessibilityLiveRegion="polite"` on dynamic banners, descriptive 1–5 star picker labels, `>= 44pt` touch targets, and dynamic font scaling resilience.
- **Files likely touched:** `frontend/src/theme/tokens.ts`, `frontend/src/components/*.tsx`, `frontend/src/screens/*.tsx`, `frontend/__tests__/*`
- **Acceptance:** All failing contrast pairs minimally adjusted; new RTNL assertions verify key roles/labels/states; zero existing tests weakened; `typecheck` & `test` green.

#### `B-03`: Offline Support — Cached Page 1 Default Discovery *(Done)*
- **Implements:** `FR-B3`
- **Depends on:** `B-02`
- **Goal:** Install `@react-native-async-storage/async-storage` via `npx expo install` (Expo SDK 58 compatible), create `frontend/src/services/discoveryCache.ts`, persist last successful unfiltered default page-1 result, and render cached cards with accessible `"Showing cached results (offline)"` banner + timestamp + **Retry** button on initial network/timeout failure.
- **Files likely touched:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/services/discoveryCache.ts`, `frontend/src/hooks/useRestaurantsDiscovery.ts`, `frontend/src/screens/DiscoveryScreen.tsx`, `frontend/__tests__/discoveryCache.test.ts`, `frontend/__tests__/DiscoveryScreen.test.tsx`
- **Acceptance:** Filtered/paginated fetches never overwrite default cache; corrupt entries safely ignored; unit + screen tests green.

#### `B-04`: Sort by Distance (Haversine + Seed Coords + `expo-location`) *(Done)*
- **Implements:** `FR-B4`
- **Depends on:** `B-03`
- **Goal:** Populate realistic deterministic Nigerian coordinates for **all 55** restaurants in `seedData.ts`, add pure TS `backend/src/utils/geo.ts`, extend `GET /api/v1/restaurants` with `sort=distance` + strict `lat`/`lng` validation + optional `distanceKm` + 4-decimal canonical hash + null-last tie-breaking by `id ASC`. Frontend: install `expo-location` via `npx expo install`, add `useUserLocation.ts`, `"Nearest"` sort option, formatted `distanceKm` display, and graceful permission-denied fallback.
- **Files likely touched:** `backend/src/db/seedData.ts`, `backend/src/utils/{geo,cursor}.ts`, `backend/src/validators/restaurants.schema.ts`, `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`, `backend/src/types/api.ts`, `backend/tests/{geo,restaurants,seedData}.test.ts`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/hooks/useUserLocation.ts`, `frontend/src/types/api.ts`, `frontend/src/utils/{format,queryParams}.ts`, `frontend/src/components/{FilterControlsBar,RestaurantCard}.tsx`, `frontend/src/screens/{DiscoveryScreen,RestaurantDetailScreen}.tsx`, `frontend/__tests__/*`
- **Acceptance:** TDD tests for Haversine math, validation, cursor tie-breaking, null coords, and denied-location fallback all green.

#### `B-05`: Railway Cloud Deployment (`backend/railway.json`) & Live Sample JSON Docs *(Done)*
- **Implements:** `FR-B5`, `README.md` live JSON examples
- **Depends on:** `B-01`, `B-04`
- **Goal:** Create `backend/railway.json` for Railway (`npm ci && npm run build`; compiled boot `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js`; `/api/v1/health` check; `PORT=8080` note; `TRUST_PROXY=1`), record the live Railway URL (`https://localbuka-restaurant-discovery-production.up.railway.app`) and ephemeral SQLite caveat, replace stale Render references with Railway across docs, and add live-verified sample JSON responses alongside `curl` examples in `README.md`.
- **Files touched:** `backend/railway.json`, `README.md`, `docs/{SPEC,ARCHITECTURE,PLAN,TESTING,OPERATIONS,PROGRESS}.md`, `docs/decisions/{README.md,ADR-009,ADR-013}`
- **Acceptance:** Zero committed secrets; live Railway endpoints verified; live sample JSON responses documented.

---

## 3. Execution Schedule (6–8 Hours Total)

| Time Block | Tasks | Exit Gate ("Definition of Done") |
| --- | --- | --- |
| **0:00–0:45** | `T-01`–`T-05b` | Repo scaffolded; `/health` hits real SQLite; `npm run migrate && npm run seed` succeeds twice with 55 restaurants |
| **0:45–2:15** | `T-06`–`T-09` | Full discovery API + TDD tests green; basic live Discovery list renders w/ local assets |
| **2:15–4:00** | `T-10`–`T-12` | Complete Discovery UI + TDD tests green: debounce, Filter Modal, chips, sort, infinite scroll, error/retry |
| **4:00–5:45** | `T-13`–`T-18` | Detail screen, AuthModal, ReviewForm + TDD tests green, atomic rating updates, sync, `401` draft preservation |
| **5:45–6:45** | `T-19`–`T-20` | Full `npm test` & `npm run typecheck` green + 10-step smoke test on Physical Phone (Expo Go) |
| **6:45–7:30** | `T-21` | `README.md` `curl` examples, 4–6 screenshots + 2–3 min video link, `REFLECTION.md` completed by owner |
| **7:30–8:00** | `T-22` | Cold-clone verification passes verbatim; ready to share |

---

## 4. Requirements Traceability Matrix

| Req ID | Summary | Task(s) | Planned Code Path(s) | Test Suite(s) | Status |
| --- | --- | --- | --- | --- | --- |
| `FR-1` | Schema & idempotent seed (55 restaurants) | `T-02`, `T-05a`, `T-05b` | `backend/src/db/{schema.sql,migrate.ts,seedData.ts,seed.ts}` | `schema.test.ts`, `seedData.test.ts`, `seed.test.ts` | Done |
| `FR-2` | `GET /api/v1/health` | `T-03` | `backend/src/routes/health.routes.ts`, `controllers/health.controller.ts` | `health.test.ts` | Done |
| `FR-3` | `GET /api/v1/filters` | `T-08` | `backend/src/routes/filters.routes.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Done |
| `FR-4` | Search (name, cuisine, description, escaped `LIKE`) | `T-08`, `T-09` | `backend/src/validators/restaurants.schema.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Done |
| `FR-5` | Combinable filters + strict `openNow` | `T-08`, `T-09` | `backend/src/validators/restaurants.schema.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Done |
| `FR-6` | Sorting + keyset cursor pagination | `T-06`, `T-09` | `backend/src/utils/cursor.ts`, `services/restaurants.service.ts` | `restaurants.test.ts` | Done |
| `FR-7` | Restaurant detail + paginated reviews | `T-13` | `backend/src/repositories/reviews.repo.ts`, `controllers/reviews.controller.ts` | `restaurants.test.ts` | Done |
| `FR-8` | Auth (`signup`, `login`, `me`) | `T-14a`, `T-14b` | `backend/src/services/auth.service.ts`, `middleware/auth.ts` | `auth.test.ts` | Done |
| `FR-9` | `POST /reviews` (JWT `sub`, atomic tx) | `T-15` | `backend/src/services/reviews.service.ts`, `repositories/reviews.repo.ts` | `reviews.test.ts` | Done |
| `FR-10` | Uniform error envelope & input limits | `T-03`, `T-08` | `backend/src/middleware/errorHandler.ts`, `utils/errors.ts` | `health.test.ts`, `restaurants.test.ts` | Done |
| `FR-11` | Discovery search/debounce/filters/chips/sort | `T-10`, `T-11`, `T-12` | `frontend/src/hooks/useDebounce.ts`, `components/{SearchHeader,FilterModal,ActiveFilterChips}.tsx` | `useDebounce.test.ts` | Done |
| `FR-12` | Virtualized list + loading/empty/error/retry | `T-07`, `T-10`, `T-12` | `frontend/src/components/{RestaurantList,RestaurantCard,StateViews}.tsx` | `images.test.ts`, `DiscoveryScreen.test.tsx` | Done |
| `FR-13` | Detail screen + cross-screen rating sync | `T-17`, `T-18` | `frontend/src/screens/RestaurantDetailScreen.tsx`, `hooks/useRestaurantDetail.ts` | Manual smoke test | Done |
| `FR-14` | ReviewForm validation & `401` draft preservation | `T-18` | `frontend/src/components/ReviewForm.tsx` | `ReviewForm.test.tsx` | Done |
| `FR-15` | AuthModal & session restore lifecycle | `T-16` | `frontend/src/context/AuthContext.tsx`, `screens/AuthModalScreen.tsx` | Manual smoke test | Done |
| `NFR-1` | `bcryptjs` password hashing | `T-05b`, `T-14a`, `T-14b` | `backend/src/services/auth.service.ts`, `db/seed.ts` | `seed.test.ts`, `auth.test.ts` | Done |
| `NFR-2` | `HS256` pinned JWT, fail-fast secret >= 32 | `T-01`, `T-14a`, `T-14b`, `T-16` | `backend/src/config/env.ts`, `services/auth.service.ts` | `auth.test.ts` | Done |
| `NFR-3` | Parameterized SQL + JWT `sub` isolation | `T-06`, `T-09`, `T-13`, `T-15` | `backend/src/repositories/*.ts` | `restaurants.test.ts`, `reviews.test.ts` | Done |
| `NFR-4` | No committed secrets/DBs, safe logging | `T-01`, `T-03`, `T-05b`, `T-22` | `.gitignore`, `backend/src/utils/logger.ts` | `git ls-files` check | Done |
| `NFR-5` | Strict TypeScript across both packages | `T-01`, `T-04`, `T-19`, `T-20` | `tsconfig.json` (both) | `tsc --noEmit` | Done (both packages green) |
| `NFR-6` | 10s client timeout + request cancellation | `T-04`, `T-10` | `frontend/src/services/apiClient.ts`, `hooks/useRestaurantsDiscovery.ts` | `apiClient.test.ts`, `DiscoveryScreen.test.tsx` | Done |
| `NFR-7` | Indexed keyset pagination + memoized cards | `T-02`, `T-07`, `T-09` | `schema.sql`, `RestaurantCard.tsx` | `schema.test.ts` | Done |
| `NFR-8` | Baseline accessibility, >= 44pt targets & contrast | `T-07`, `T-11`, `T-16`–`T-18` | `frontend/src/components/*.tsx` | Component review | Done |
| `NFR-9` | Physical Phone (Expo Go) & networking matrix | `T-04`, `T-20`, `T-21` | `README.md`, `frontend/src/config/env.ts` | On-device smoke test | Done (all 10 steps verified on device) |
| `NFR-10` | UTC ISO-8601 timestamps & SQL portability | `T-02` | `backend/src/db/schema.sql` | `schema.test.ts` | Done |
| `FR-B1` | Tiered API rate limiting + `TRUST_PROXY` | `B-01` | `backend/src/middleware/rateLimit.ts`, `config/env.ts`, `app.ts` | `rateLimit.test.ts` | Done |
| `FR-B2` | Zero-dependency accessibility & contrast audit | `B-02` | `frontend/src/theme/tokens.ts`, `components/*.tsx`, `screens/*.tsx` | `DiscoveryScreen.test.tsx`, `ReviewForm.test.tsx` | Done |
| `FR-B3` | Offline page-1 default Discovery cache | `B-03` | `frontend/src/services/discoveryCache.ts`, `hooks/useRestaurantsDiscovery.ts` | `discoveryCache.test.ts`, `DiscoveryScreen.test.tsx` | Done |
| `FR-B4` | Haversine distance sort + `expo-location` | `B-04` | `backend/src/utils/geo.ts`, `db/seedData.ts`, `frontend/src/hooks/useUserLocation.ts` | `geo.test.ts`, `restaurants.test.ts`, `useUserLocation.test.ts` | Done |
| `FR-B5` | Railway cloud deployment + live JSON docs | `B-05` | `backend/railway.json`, `README.md` | Live Railway `/api/v1/health` + `curl` checks | Done |
