# PLAN: LocalBuka Restaurant Discovery

> **Phase:** 3 — Vertical-Slice Plan & Traceability  
> **Previous:** [ARCHITECTURE.md](ARCHITECTURE.md) | **Status Log:** [PROGRESS.md](PROGRESS.md) | **Testing:** [TESTING.md](TESTING.md)

This plan uses **vertical slices** starting with a **walking skeleton** so an end-to-end running path exists early. Each task is sized to **15–45 minutes** of focused work touching a small, reviewable set of files.

---

## 1. Milestones Overview

| Milestone | Theme | Tasks | Time Budget |
| --- | --- | --- | --- |
| **M1** | Walking Skeleton (repo, backend `/health`, frontend pings `/health`) | `T-01`–`T-03` | 0:00–0:45 |
| **M2** | Data Layer & First Vertical Slice (schema, seed 55 restaurants, list API + Discovery list) | `T-04`–`T-07` | 0:45–2:15 |
| **M3** | Full Discovery (filters metadata, search, combinable filters, sort, cursor pagination, UI controls) | `T-08`–`T-12` | 2:15–4:00 |
| **M4** | Auth, Detail & Reviews (detail/reviews API, signup/login/me, AuthModal, ReviewForm + sync) | `T-13`–`T-18` | 4:00–5:45 |
| **M5** | Automated Testing & Cross-Target Verification | `T-19`–`T-20` | 5:45–6:45 |
| **M6** | Final Documentation, Demo & Cold-Clone Verification | `T-21`–`T-22` | 6:45–8:00 |

---

## 2. Task Definitions

### Milestone 1: Walking Skeleton

#### `T-01`: Backend Package & Config Scaffold
- **Implements:** `NFR-2`, `NFR-4`, `NFR-5`
- **Depends on:** None
- **Goal:** Initialize `backend/` TypeScript + Express + Jest project with Zod env validation and error utilities.
- **Files likely touched:** `backend/package.json`, `backend/package-lock.json`, `backend/tsconfig.json`, `backend/jest.config.ts`, `backend/src/config/env.ts`, `backend/src/utils/errors.ts`, `backend/src/utils/logger.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §2–3 & §6. Fails fast if `JWT_SECRET` < 32 chars in dev/prod.
- **Acceptance:**
  - `tsc --noEmit` passes with `strict: true`.
  - Missing/short `JWT_SECRET` exits with a clear error message.
  - Scripts exist: `dev`, `build`, `typecheck`, `test`, `migrate`, `seed`.
- **Out of scope:** DB schema, routes, frontend.
- **How to verify:** `cd backend && npm run typecheck`

#### `T-02`: Backend Express App, Middleware Pipeline & `/health`
- **Implements:** `FR-2`, `FR-10`, `NFR-4`
- **Depends on:** `T-01`
- **Goal:** Build `app.ts` (exported for Supertest without `app.listen`), `server.ts`, middleware order (`requestId`, `helmet`, `cors`, `json 100kb`, routes, 404, global error handler), and `GET /api/v1/health`.
- **Files likely touched:** `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/middleware/requestId.ts`, `backend/src/middleware/errorHandler.ts`, `backend/src/routes/health.routes.ts`, `backend/src/controllers/health.controller.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.2 & §6.3.
- **Acceptance:**
  - `GET /api/v1/health` returns `200` (DB check stubbed until `T-04`, replaced cleanly in `T-04`).
  - Unknown route returns `404 { error: { code: "NOT_FOUND", ... } }`.
  - Malformed JSON returns `400 { error: { code: "INVALID_JSON", ... } }`.
- **Out of scope:** Restaurant or auth routes.
- **How to verify:** Start server and `curl http://localhost:4000/api/v1/health`.

#### `T-03`: Frontend Expo Scaffold & `apiClient` Skeleton
- **Implements:** `NFR-5`, `NFR-6`, `NFR-9`
- **Depends on:** `T-02` (resolve `OQ-1` runtime target first)
- **Goal:** Initialize Expo + TypeScript (`strict: true`) + React Navigation Native Stack + `apiClient` (10s `AbortController` timeout + typed `AppApiError`) + theme tokens + minimal Discovery shell that verifies connectivity to `/health`.
- **Files likely touched:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/tsconfig.json`, `frontend/app.json`, `frontend/jest.config.js`, `frontend/App.tsx`, `frontend/src/config/env.ts`, `frontend/src/services/apiClient.ts`, `frontend/src/types/api.ts`, `frontend/src/theme/tokens.ts`, `frontend/src/navigation/RootNavigator.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §3.2 & §8.
- **Acceptance:**
  - `tsc --noEmit` passes in `frontend/`.
  - `apiClient` parses `{ error: { code, message, fieldErrors } }` and aborts after 10s.
  - App boots cleanly on the chosen target (`OQ-1`) and reaches `/api/v1/health`.
- **Out of scope:** Full Discovery UI, Auth, Detail screen.
- **How to verify:** `cd frontend && npm run typecheck && npx expo start`

---

### Milestone 2: Data Layer & First Vertical Slice

#### `T-04`: SQLite Connection, Canonical Schema & Migration Script
- **Implements:** `FR-1`, `FR-2`, `NFR-10`
- **Depends on:** `T-02`
- **Goal:** Add `better-sqlite3` singleton (`WAL`, `foreign_keys = ON`), `schema.sql`, `migrate.ts`, and wire real DB ping into `GET /api/v1/health`.
- **Files likely touched:** `backend/src/db/connection.ts`, `backend/src/db/schema.sql`, `backend/src/db/migrate.ts`, `backend/src/controllers/health.controller.ts`, `backend/src/server.ts`, `backend/tests/helpers/testDb.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.2.
- **Acceptance:**
  - `npm run migrate` succeeds twice idempotently.
  - All 7 tables, `CHECK` constraints, foreign keys, and 8 indexes exist.
  - `GET /api/v1/health` returns `200` with `database: "connected"` (and `503` on DB failure).
- **Out of scope:** Seed data, restaurant queries.
- **How to verify:** `cd backend && npm run migrate && npm run migrate`

#### `T-05`: Deterministic Seed Script (55 Nigerian Restaurants)
- **Implements:** `FR-1`, `NFR-1`
- **Depends on:** `T-04` (resolve `OQ-2` image strategy & `OQ-8` demo account email)
- **Goal:** Seed exactly 55 realistic Nigerian restaurants, 7 cuisines (>= 6 each), 6 dietary options, 3 bcrypt-hashed reviewer accounts, realistic reviews, deliberate ties, 3 zero-review restaurants, and 3 description-only keyword restaurants.
- **Files likely touched:** `backend/src/db/seed.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.4.
- **Acceptance:**
  - Running `npm run seed` twice yields exactly 55 restaurants with zero duplicates.
  - `restaurants.rating` & `restaurants.review_count` match actual `reviews` rows.
  - Reviewer `password_hash` is bcrypt-hashed, never plaintext.
- **Out of scope:** API endpoints, UI.
- **How to verify:** Run `npm run seed` twice and inspect table counts via Node/SQLite one-liner.

#### `T-06`: Restaurants Repository & Basic List API Slice
- **Implements:** `FR-6`, `NFR-3`
- **Depends on:** `T-05`
- **Goal:** Implement `restaurants.repo.ts` (`snake_case` → `camelCase` mapper), `restaurants.service.ts`, `restaurants.controller.ts`, `restaurants.routes.ts`, and `GET /api/v1/restaurants` returning real paginated rows (default sort `rating DESC, id ASC`, `limit=12`).
- **Files likely touched:** `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`, `backend/src/controllers/restaurants.controller.ts`, `backend/src/routes/restaurants.routes.ts`, `backend/src/types/api.ts`, `backend/src/app.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.4.
- **Acceptance:**
  - Returns `{ data: [...], pageInfo: { nextCursor, hasMore, limit } }` in strict `camelCase`.
  - Zero raw DB rows leaked to HTTP responses.
- **Out of scope:** Advanced filters, search, cursor validation (added in `T-08`–`T-09`).
- **How to verify:** `curl "http://localhost:4000/api/v1/restaurants?limit=12"`

#### `T-07`: Basic Frontend Discovery List (End-to-End Slice)
- **Implements:** `FR-12`, `NFR-8`
- **Depends on:** `T-03`, `T-06`
- **Goal:** Render live restaurants from `GET /api/v1/restaurants` in `DiscoveryScreen` using `RestaurantList`, `RestaurantCard` (with image `onError` fallback & `"New"` badge for 0 reviews), and `StateViews` (`LoadingView`, `EmptyView`, `ErrorView`).
- **Files likely touched:** `frontend/src/services/restaurantsApi.ts`, `frontend/src/utils/format.ts`, `frontend/src/components/StateViews.tsx`, `frontend/src/components/RestaurantCard.tsx`, `frontend/src/components/RestaurantList.tsx`, `frontend/src/screens/DiscoveryScreen.tsx`, `frontend/assets/`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.2 & §8.4.
- **Acceptance:**
  - Initial load shows `LoadingView` → real API cards (zero mock arrays).
  - Unreachable backend shows `ErrorView` with working `Retry`.
  - Broken image URLs fall back to local bundled asset.
- **Out of scope:** Search, filters, sorting, infinite scroll.
- **How to verify:** Launch app against live backend, then stop backend and verify `ErrorView` + `Retry`.

---

### Milestone 3: Full Discovery (Search, Filters, Sort, Pagination)

#### `T-08`: Filter Metadata Endpoint (`GET /api/v1/filters`) & Zod Query Validation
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

#### `T-09`: Full Search, Combined Filtering, Sorting & Keyset Cursor Engine
- **Implements:** `FR-4`, `FR-5`, `FR-6`, `NFR-3`, `NFR-7`
- **Depends on:** `T-08`
- **Goal:** Implement `utils/cursor.ts` (Base64URL `{ v, sort, order, value, id, filterHash }`), escaped `LIKE` search across `name`, `cuisine`, `short_description`, OR-within / AND-across filters, `sort`/`order`, and `limit + 1` cursor pagination with `id ASC` tie-breaker.
- **Files likely touched:** `backend/src/utils/cursor.ts`, `backend/src/repositories/restaurants.repo.ts`, `backend/src/services/restaurants.service.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.4 & [ADR-003](decisions/ADR-003-cursor-based-keyset-pagination.md), [ADR-008](decisions/ADR-008-search-escape-and-filter-boolean-semantics.md).
- **Acceptance:**
  - Wildcard `q=%` does not dump all rows.
  - Traversing all pages with `limit=5` across tied ratings returns zero duplicates and zero skipped rows.
  - Tampered/mismatched cursor returns `400 INVALID_CURSOR`.
- **Out of scope:** Frontend hooks/UI.
- **How to verify:** `curl` traversal across pages + wildcard + mismatched cursor tests.

#### `T-10`: Frontend `useDebounce`, `queryParams`, `useFilterOptions` & `useRestaurantsDiscovery`
- **Implements:** `FR-11`, `FR-12`, `NFR-6`
- **Depends on:** `T-07`, `T-09`
- **Goal:** Build discovery state hook with 300ms debounce, `AbortController` request cancellation, `isFetchingNextRef` pagination lock, `id`-based deduplication, pull-to-refresh, and page-2+ error retention.
- **Files likely touched:** `frontend/src/hooks/useDebounce.ts`, `frontend/src/hooks/useFilterOptions.ts`, `frontend/src/hooks/useRestaurantsDiscovery.ts`, `frontend/src/utils/queryParams.ts`, `frontend/src/services/restaurantsApi.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.3 & §8.5.
- **Acceptance:**
  - Rapid search typing aborts stale requests and resets cursor to `null`.
  - Page 2+ error keeps page 1 items visible.
- **Out of scope:** Filter modal/chips components.
- **How to verify:** Typecheck + wire into `T-11`/`T-12`.

#### `T-11`: Discovery Search Header, Filter Controls, Modal & Active Chips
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

#### `T-12`: Wire Complete Discovery Screen (Infinite Scroll, Pull-to-Refresh, Retry Footer)
- **Implements:** `FR-11`, `FR-12`
- **Depends on:** `T-11`
- **Goal:** Connect `useRestaurantsDiscovery` and `useFilterOptions` into `DiscoveryScreen` with `onEndReached`, `RefreshControl`, pagination retry footer, and `EmptyView` Clear All Filters action.
- **Files likely touched:** `frontend/src/screens/DiscoveryScreen.tsx`, `frontend/src/components/RestaurantList.tsx`
- **Acceptance:**
  - Scrolling loads pages cleanly with zero duplicate keys.
  - Pull-to-refresh preserves current list until fresh page 1 replaces it.
  - Empty results show `EmptyView` with working `Clear All Filters`.
- **Out of scope:** Detail screen, auth.
- **How to verify:** Manual scroll + refresh + offline retry test.

---

### Milestone 4: Auth, Detail Screen & Reviews

#### `T-13`: Backend Restaurant Detail & Paginated Reviews Read Endpoints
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

#### `T-14`: Backend Auth (`signup`, `login`, `me`, `requireAuth` Middleware)
- **Implements:** `FR-8`, `NFR-1`, `NFR-2`, `NFR-4`
- **Depends on:** `T-04`
- **Goal:** Implement `users.repo.ts`, `auth.service.ts` (`bcryptjs` cost 10, `HS256` pinned JWT), `auth.schema.ts` (password 8..72), `auth.controller.ts`, `auth.routes.ts`, `middleware/auth.ts` (`UNAUTHORIZED` vs `TOKEN_EXPIRED`), and `types/express.d.ts`.
- **Files likely touched:** `backend/src/repositories/users.repo.ts`, `backend/src/services/auth.service.ts`, `backend/src/validators/auth.schema.ts`, `backend/src/controllers/auth.controller.ts`, `backend/src/routes/auth.routes.ts`, `backend/src/middleware/auth.ts`, `backend/src/types/express.d.ts`, `backend/src/app.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §5.7–5.9 & §7.
- **Acceptance:**
  - Duplicate email (any casing) returns `409 EMAIL_ALREADY_EXISTS`.
  - Unknown email and wrong password return identical `401 INVALID_CREDENTIALS`.
  - Expired JWT returns `401 TOKEN_EXPIRED`.
- **Out of scope:** Frontend auth modal.
- **How to verify:** `curl` signup, duplicate signup, login (valid/bad), `/auth/me` (valid/missing/expired).

#### `T-15`: Backend Authenticated Review Submission (`POST /api/v1/restaurants/:id/reviews`)
- **Implements:** `FR-9`, `NFR-3`
- **Depends on:** `T-13`, `T-14`
- **Goal:** Protect `POST /restaurants/:id/reviews` with `requireAuth`, validate `{ rating: int 1..5, comment: trimmed 1..1000 }`, ignore any spoofed `userId`, insert + recalculate `rating` and `review_count` atomically in a single SQLite transaction, return `{ review, restaurantSummary }`.
- **Files likely touched:** `backend/src/validators/reviews.schema.ts`, `backend/src/repositories/reviews.repo.ts`, `backend/src/services/reviews.service.ts`, `backend/src/controllers/reviews.controller.ts`, `backend/src/routes/restaurants.routes.ts`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §4.3 & §5.10.
- **Acceptance:**
  - `review.author.id` strictly matches JWT `sub` even if body sends another `userId`.
  - Restaurant `rating` & `review_count` update atomically.
  - Nonexistent restaurant returns `404 RESTAURANT_NOT_FOUND`.
- **Out of scope:** Frontend form.
- **How to verify:** `curl` valid, unauthenticated, spoofed `userId`, invalid rating, whitespace comment.

#### `T-16`: Frontend `tokenStorage`, `AuthContext` & `AuthModalScreen`
- **Implements:** `FR-15`, `NFR-2`, `NFR-8`
- **Depends on:** `T-03`, `T-14`
- **Goal:** Implement `tokenStorage.ts` (`expo-secure-store` native, `localStorage` web only), `authApi.ts`, `AuthContext.tsx` (mount restore via `/auth/me`, silent `401` clear, `handleUnauthorized()`), and `AuthModalScreen.tsx` (login/signup toggle, reason banner).
- **Files likely touched:** `frontend/src/services/tokenStorage.ts`, `frontend/src/services/authApi.ts`, `frontend/src/context/AuthContext.tsx`, `frontend/src/screens/AuthModalScreen.tsx`, `frontend/src/navigation/RootNavigator.tsx`, `frontend/src/components/SearchHeader.tsx`, `frontend/App.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §7 & §8.1.
- **Acceptance:**
  - App restores valid session on reload; clears invalid/expired token silently.
  - AuthModal displays `"Your session has expired. Please log in again."` when opened with `reason: 'session_expired'`.
- **Out of scope:** Review submission UI.
- **How to verify:** Sign up, reload app, verify persistence, log out, log in.

#### `T-17`: Frontend `RestaurantDetailScreen`, `ReviewList` & `useRestaurantDetail`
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

#### `T-18`: Frontend `ReviewForm`, Draft Preservation & Cross-Screen Rating Sync
- **Implements:** `FR-13`, `FR-14`, `NFR-8`
- **Depends on:** `T-15`, `T-16`, `T-17`
- **Goal:** Implement `ReviewForm` (1–5 star picker, `0/1000` counter, inline validation, double-submit disabled state, `KeyboardAvoidingView`, draft preservation across `AuthModal` and `401 TOKEN_EXPIRED`), prepend review on `201`, and sync updated `rating`/`reviewCount` back to `DiscoveryScreen` without resetting scroll position.
- **Files likely touched:** `frontend/src/components/ReviewForm.tsx`, `frontend/src/screens/RestaurantDetailScreen.tsx`, `frontend/src/hooks/useRestaurantDetail.ts`, `frontend/src/screens/DiscoveryScreen.tsx`
- **Behavior/contract:** Per [ARCHITECTURE.md](ARCHITECTURE.md) §8.3 & §8.5.
- **Acceptance:**
  - Submitting empty rating or whitespace comment shows inline error without calling API.
  - `401 TOKEN_EXPIRED` opens AuthModal while preserving typed draft.
  - After `201`, review appears immediately and Discovery card reflects new rating/count.
- **Out of scope:** Bonus features.
- **How to verify:** End-to-end review flow logged out, logged in, invalid, and expired-token simulation.

---

### Milestone 5: Automated Testing & Cross-Target Verification

#### `T-19`: Backend Automated Test Suite
- **Implements:** `FR-1`..`FR-10`, `NFR-1`..`NFR-4`
- **Depends on:** `T-09`, `T-15`
- **Goal:** Write high-signal Jest + Supertest suites running against isolated `:memory:`/temp SQLite DBs covering every row in [TESTING.md](TESTING.md) §2.
- **Files likely touched:** `backend/tests/restaurants.test.ts`, `backend/tests/auth.test.ts`, `backend/tests/reviews.test.ts`
- **Acceptance:** All backend tests pass cleanly with `cd backend && npm test` and `describe("FR-x: ...")` labels.
- **Out of scope:** Production load tests.
- **How to verify:** `cd backend && npm test && npm run typecheck`

#### `T-20`: Frontend Automated Test Suite & Cross-Target Networking Check
- **Implements:** `FR-11`..`FR-15`, `NFR-5`, `NFR-6`, `NFR-9`
- **Depends on:** `T-18`
- **Goal:** Write Jest + React Native Testing Library tests covering `useDebounce`, `DiscoveryScreen` states, and `ReviewForm` validation/`401` draft preservation per [TESTING.md](TESTING.md) §3; verify networking on target runtime (`OQ-1`).
- **Files likely touched:** `frontend/__tests__/useDebounce.test.ts`, `frontend/__tests__/DiscoveryScreen.test.tsx`, `frontend/__tests__/ReviewForm.test.tsx`
- **Acceptance:** All frontend tests pass cleanly with `cd frontend && npm test`; manual 10-step smoke test passes.
- **Out of scope:** E2E Detox/Playwright suite.
- **How to verify:** `cd frontend && npm test && npm run typecheck`

---

### Milestone 6: Final Documentation & Cold-Clone Verification

#### `T-21`: Finalize `README.md` (`curl` Examples, Demo Account, Screenshots/Video) & `REFLECTION.md`
- **Implements:** Deliverables (Assessment 15%)
- **Depends on:** `T-19`, `T-20` (resolve `OQ-3`, `OQ-7`, `OQ-8`)
- **Goal:** Populate `README.md` with exact verified commands, ready-to-copy `curl` examples (and optional `docs/postman_collection.json`), local-dev demo account, and screenshots/2–3 min video link. Prompt human author to complete `REFLECTION.md` Q5 & Q6.
- **Files likely touched:** `README.md`, `docs/screenshots/`, `docs/REFLECTION.md`, optional `docs/postman_collection.json`
- **Acceptance:** Zero placeholders remain except human-authored items completed by the owner; zero committed `.env` or `.sqlite` files.
- **How to verify:** Check `git ls-files` and preview rendered Markdown links.

#### `T-22`: Cold-Clone Verification
- **Implements:** `NFR-4`, `NFR-5`, Deliverables
- **Depends on:** `T-21`
- **Goal:** Clone the repo into a fresh directory and execute every setup, migrate, seed, test, and run command verbatim from `README.md`.
- **Acceptance:** Every command works without undocumented steps; final submission checklist in [OPERATIONS.md](OPERATIONS.md) §5 passes 100%.
- **How to verify:** Clean clone run + manual smoke test spot-check.

---

## 3. Execution Schedule (6–8 Hours Total)

| Time Block | Tasks | Exit Gate ("Definition of Done") |
| --- | --- | --- |
| **0:00–0:45** | `T-01`–`T-05` | Repo scaffolded; `npm run migrate && npm run seed` succeeds twice with 55 restaurants |
| **0:45–2:15** | `T-06`–`T-09` | Full discovery API verified via `curl`; basic live Discovery list renders |
| **2:15–4:00** | `T-10`–`T-12` | Complete Discovery UI: debounce, Filter Modal, chips, sort, infinite scroll, error/retry |
| **4:00–5:45** | `T-13`–`T-18` | Detail screen, AuthModal, ReviewForm, atomic rating updates, cross-screen sync, `401` draft preservation |
| **5:45–6:45** | `T-19`–`T-20` | `npm test` & `npm run typecheck` green in both `backend/` and `frontend/` |
| **6:45–7:30** | `T-21` | `README.md` `curl` examples, screenshots/video, `REFLECTION.md` completed by owner |
| **7:30–8:00** | `T-22` | Cold-clone verification passes verbatim; ready to share |

---

## 4. Requirements Traceability Matrix

| Req ID | Summary | Task(s) | Planned Code Path(s) | Test Suite(s) | Status |
| --- | --- | --- | --- | --- | --- |
| `FR-1` | Schema & idempotent seed (55 restaurants) | `T-04`, `T-05` | `backend/src/db/{schema.sql,migrate.ts,seed.ts}` | `testDb.ts`, `restaurants.test.ts` | Pending |
| `FR-2` | `GET /api/v1/health` | `T-02`, `T-04` | `backend/src/routes/health.routes.ts`, `controllers/health.controller.ts` | `restaurants.test.ts` | Pending |
| `FR-3` | `GET /api/v1/filters` | `T-08` | `backend/src/routes/restaurants.routes.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Pending |
| `FR-4` | Search (name, cuisine, description, escaped `LIKE`) | `T-08`, `T-09` | `backend/src/validators/restaurants.schema.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Pending |
| `FR-5` | Combinable filters + strict `openNow` | `T-08`, `T-09` | `backend/src/validators/restaurants.schema.ts`, `repositories/restaurants.repo.ts` | `restaurants.test.ts` | Pending |
| `FR-6` | Sorting + keyset cursor pagination | `T-06`, `T-09` | `backend/src/utils/cursor.ts`, `services/restaurants.service.ts` | `restaurants.test.ts` | Pending |
| `FR-7` | Restaurant detail + paginated reviews | `T-13` | `backend/src/repositories/reviews.repo.ts`, `controllers/reviews.controller.ts` | `restaurants.test.ts`, `reviews.test.ts` | Pending |
| `FR-8` | Auth (`signup`, `login`, `me`) | `T-14` | `backend/src/services/auth.service.ts`, `middleware/auth.ts` | `auth.test.ts` | Pending |
| `FR-9` | `POST /reviews` (JWT `sub`, atomic tx) | `T-15` | `backend/src/services/reviews.service.ts`, `repositories/reviews.repo.ts` | `reviews.test.ts` | Pending |
| `FR-10` | Uniform error envelope & input limits | `T-02`, `T-08` | `backend/src/middleware/errorHandler.ts`, `utils/errors.ts` | `restaurants.test.ts`, `auth.test.ts` | Pending |
| `FR-11` | Discovery search/debounce/filters/chips/sort | `T-10`, `T-11`, `T-12` | `frontend/src/hooks/useDebounce.ts`, `components/{SearchHeader,FilterModal,ActiveFilterChips}.tsx` | `useDebounce.test.ts` | Pending |
| `FR-12` | Virtualized list + loading/empty/error/retry | `T-07`, `T-10`, `T-12` | `frontend/src/components/{RestaurantList,RestaurantCard,StateViews}.tsx` | `DiscoveryScreen.test.tsx` | Pending |
| `FR-13` | Detail screen + cross-screen rating sync | `T-17`, `T-18` | `frontend/src/screens/RestaurantDetailScreen.tsx`, `hooks/useRestaurantDetail.ts` | Manual smoke test | Pending |
| `FR-14` | ReviewForm validation & `401` draft preservation | `T-18` | `frontend/src/components/ReviewForm.tsx` | `ReviewForm.test.tsx` | Pending |
| `FR-15` | AuthModal & session restore lifecycle | `T-16` | `frontend/src/context/AuthContext.tsx`, `screens/AuthModalScreen.tsx` | Manual smoke test | Pending |
| `NFR-1` | `bcryptjs` password hashing | `T-05`, `T-14` | `backend/src/services/auth.service.ts`, `db/seed.ts` | `auth.test.ts` | Pending |
| `NFR-2` | `HS256` pinned JWT, fail-fast secret >= 32 | `T-01`, `T-14`, `T-16` | `backend/src/config/env.ts`, `services/auth.service.ts` | `auth.test.ts` | Pending |
| `NFR-3` | Parameterized SQL + JWT `sub` isolation | `T-06`, `T-09`, `T-13`, `T-15` | `backend/src/repositories/*.ts` | `restaurants.test.ts`, `reviews.test.ts` | Pending |
| `NFR-4` | No committed secrets/DBs, safe logging | `T-01`, `T-02`, `T-22` | `.gitignore`, `backend/src/utils/logger.ts` | `git ls-files` check | Pending |
| `NFR-5` | Strict TypeScript across both packages | `T-01`, `T-03`, `T-19`, `T-20` | `tsconfig.json` (both) | `tsc --noEmit` | Pending |
| `NFR-6` | 10s client timeout + request cancellation | `T-03`, `T-10` | `frontend/src/services/apiClient.ts`, `hooks/useRestaurantsDiscovery.ts` | `DiscoveryScreen.test.tsx` + manual | Pending |
| `NFR-7` | Indexed keyset pagination + memoized cards | `T-04`, `T-07`, `T-09` | `schema.sql`, `RestaurantCard.tsx` | Code review | Pending |
| `NFR-8` | Baseline accessibility & >= 44pt targets | `T-07`, `T-11`, `T-16`–`T-18` | `frontend/src/components/*.tsx` | Component review | Pending |
| `NFR-9` | Local networking matrix & web fallback note | `T-03`, `T-20`, `T-21` | `README.md`, `frontend/src/config/env.ts` | Manual target run | Pending |
| `NFR-10` | UTC ISO-8601 timestamps & SQL portability | `T-04` | `backend/src/db/schema.sql` | Schema inspection | Pending |
