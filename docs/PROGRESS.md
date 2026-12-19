# PROGRESS: LocalBuka Restaurant Discovery

## Last Updated
2026-12-19

## Done
- Repository directory skeleton created (`docs/`, `docs/decisions/`, `docs/screenshots/`, `backend/src/*`, `backend/tests/helpers/`, `frontend/src/*`, `frontend/__tests__/`, `frontend/assets/`).
- `.gitignore`, `backend/.env.example`, and `frontend/.env.example` created.
- Complete documentation suite written:
  - `README.md`
  - `docs/PROBLEM.md`
  - `docs/SPEC.md`
  - `docs/ARCHITECTURE.md`
  - `docs/PLAN.md`
  - `docs/TESTING.md`
  - `docs/OPERATIONS.md`
  - `docs/REFLECTION.md` (Q1–Q4 drafted; Q5 & Q6 templates pending human author)
  - `docs/LEARNING.md` (template)
  - `docs/decisions/README.md` + `ADR-001` through `ADR-008`

- `T-01`: Backend package & config scaffold complete (`backend/package.json`, `package-lock.json`, `tsconfig.json`, `jest.config.ts`, `tests/helpers/jestEnv.ts`, `src/config/env.ts`, `src/utils/errors.ts`, `src/utils/logger.ts`). Verified `better-sqlite3@13.2.0` prebuilt binary loads on Node `v24.13.1`, `tsc --noEmit`, `npm run build`, `npm test`, env fail-fast, and logger secret redaction.

- `T-02`: SQLite connection (`WAL`, `foreign_keys = ON`), canonical `schema.sql` (7 tables, `CHECK` constraints, 8 indexes), idempotent `migrate.ts` (independent of `JWT_SECRET`), `schema.sql` copy in `build`, `tests/helpers/testDb.ts`, and `tests/schema.test.ts` (5/5 passing). Fixed `jest.config.ts` transform `types` so `ts-jest` loads `@types/jest` alongside `node`.

- `T-03`: Express app (`createApp` exported without `app.listen`), `server.ts` (bound to `0.0.0.0` for LAN/Expo Go, graceful shutdown), `requestId` middleware + safe structured request logging, `helmet`, `cors` allowlist, `100kb` JSON limit, uniform `errorHandler` + `notFoundHandler`, real DB `GET /api/v1/health`, and `tests/health.test.ts` (5/5 passing; 10/10 total). Live server verified against local `backend/.env`.

- `T-04`: Frontend Expo SDK 58 scaffold (`package.json`, `package-lock.json`, `index.ts`, `app.json`, `tsconfig.json`, `jest.config.js`, `App.tsx`), `src/config/env.ts`, `src/types/api.ts`, `src/services/apiClient.ts` (10s `AbortController` timeout, uniform error envelope parsing, token getter), `src/theme/tokens.ts`, `src/navigation/RootNavigator.tsx`, minimal `src/screens/DiscoveryScreen.tsx` (live `/api/v1/health` check), and `__tests__/apiClient.test.ts` (4/4 passing; `tsc --noEmit` passing in both packages).

- Physical Phone + Expo Go walking skeleton verified on real hardware (`http://10.200.99.219:4000/api/v1/health` responds cleanly; `exp://10.200.99.219:8081` loads with no SDK mismatch).
- `T-05a`: Deterministic seed catalog (`backend/src/db/seedData.ts` — 55 unique Nigerian restaurants, 7 cuisines >= 6 each, 6 dietary options, tier counts 15/18/14/8, 41 open / 14 closed, deliberate ties at `4.5` rating and `30` min delivery, 4 zero-review spots, 4 unique description-only keywords, valid `asset://` keys incl. `asset://default`, 3 password-free reviewer profiles) and `backend/tests/seedData.test.ts` (6/6 passing; 16/16 backend tests total).

- `T-05b`: Idempotent seed runner (`backend/src/db/seed.ts` reading `DEMO_USER_PASSWORD` from `backend/.env`, `bcryptjs` cost 10, random passwords for other 2 reviewers, single-transaction aggregate recompute), `createSeededTestDb()` helper, and `backend/tests/seed.test.ts` (3/3 passing; 19/19 backend tests total). Verified `npm run seed` twice on local `./data/localbuka.sqlite` (`55` restaurants, `7` cuisines, `6` dietary options, `3` users, `100` reviews — identical on both runs).

- `T-06`: Shared API DTOs (`backend/src/types/api.ts`), batched parameterized `RestaurantsRepository` with strict `snake_case` → `camelCase` mapping, `RestaurantsService`, controller, router mounted at `/api/v1/restaurants`, and initial `tests/restaurants.test.ts` (`5` suites, `20/20` passing; verified live `GET /api/v1/restaurants`).

- `T-07`: Generated 8 cohesive `480×360` PNG category assets in `frontend/assets/` (`nigerian.png`, `suya-and-grill.png`, `swallow.png`, `pepper-soup.png`, `jollof.png`, `continental.png`, `desserts.png`, `default.png`), added `utils/images.ts` (`resolveRestaurantImage` w/ default fallback), `utils/format.ts`, `services/restaurantsApi.ts`, `StateViews.tsx`, memoized `RestaurantCard.tsx` (`onError` fallback + `"New"` badge), `RestaurantList.tsx`, live `DiscoveryScreen.tsx` (zero mocks), and `__tests__/images.test.ts` (2 suites, 6/6 frontend tests passing). **Milestone 2 complete.**

- `T-08`: Added `validators/restaurants.schema.ts` (strict `parseRestaurantListQuery` canonicalizing comma-separated/repeated arrays, strict `openNow` `"true"`/`"false"`, strict `minRating`/`priceTier`/`limit`, `q` max 100 chars, and `parsePositiveIntId`), `GET /api/v1/filters` (`routes/filters.routes.ts`), and 16 new tests in `tests/restaurants.test.ts` (`5` suites, `36/36` passing).

- `T-09`: TDD full discovery engine — `utils/cursor.ts` (canonical SHA-256 `filterHash`, Base64URL cursor encode/decode, `escapeLikePattern`), parameterized `EXISTS` SQL builder in `restaurants.repo.ts` (3-field search, OR-within/AND-across filters, all 6 sort/order comparators w/ `id ASC` tie-breaker), wired through `service.list(query)` and `controller.list`. Verified 23/23 tests in `restaurants.test.ts` (incl. 55-row `limit=5` cursor traversal w/ zero duplicates/skips and `INVALID_CURSOR` checks).

- `T-10`: TDD `useDebounce` (`__tests__/useDebounce.test.ts` red → green), `utils/queryParams.ts`, extended `services/restaurantsApi.ts` (`fetchFilterOptions` + parameterized `fetchRestaurants`), `hooks/useFilterOptions.ts`, and `hooks/useRestaurantsDiscovery.ts` (`AbortController` cancellation, `isFetchingNextRef` lock, `id`-dedupe, refresh, page-2+ error retention, summary patch helper for cross-screen sync). Updated `DiscoveryScreen.tsx` call signature. Frontend: `3` suites, `7/7` passing; `typecheck` green.

- `T-11`: Added `SearchHeader.tsx`, `FilterControlsBar.tsx`, `FilterModal.tsx` (draft-vs-apply, Reset, live `/filters` options), and `ActiveFilterChips.tsx` (removable chips + Clear all), all with `>= 44pt` tap targets and baseline accessibility labels/roles. Frontend `typecheck` and `7/7` tests green.

- `T-12`: TDD `DiscoveryScreen.test.tsx` (loading, empty + Clear All Filters, error + Retry) + wired complete `DiscoveryScreen.tsx`, `RestaurantList.tsx` (`onEndReached`, `RefreshControl`, pagination retry footer), and `RootNavigator.tsx` (`headerShown: false` for Discovery). Switched `SafeAreaView` to `react-native-safe-area-context`. Frontend: `4` suites, `10/10` passing; `typecheck` green. **Milestone 3 complete.**

- `T-13`: Implemented `GET /api/v1/restaurants/:id` and paginated `GET /api/v1/restaurants/:id/reviews` (public `{ id, displayName }` author projection, Base64URL `{ v, createdAt, id }` cursor encode/decode, `400 INVALID_CURSOR`, `404 RESTAURANT_NOT_FOUND`, `400 VALIDATION_ERROR` for invalid IDs). Backend: `5` suites, `46/46` passing; `typecheck` & `build` green.

- `T-14a`: Added `UserDto`/`AuthResponse` (`types/api.ts`), `validators/auth.schema.ts` (`displayName` trimmed before `2..60`, `email` trimmed/lowercased, `password` `8..72`), `repositories/users.repo.ts`, and `services/auth.service.ts` (`bcryptjs` cost 10, `HS256` pinned JWT sign/verify, `TOKEN_EXPIRED` vs `UNAUTHORIZED`, generic `INVALID_CREDENTIALS`). `typecheck` & `build` green.

- `T-14b`: TDD `auth.test.ts` (red → green), `types/express.d.ts` (`req.user`), `middleware/auth.ts` (`createRequireAuth`), `controllers/auth.controller.ts`, `routes/auth.routes.ts`, mounted `/api/v1/auth` in `app.ts` & `server.ts`. Backend: `6` suites, `51/51` passing; `typecheck` & `build` green.

- `T-15`: TDD `reviews.test.ts` (11/11 red → green), `validators/reviews.schema.ts`, transactional `createWithAggregateUpdate()` in `reviews.repo.ts`, `services/reviews.service.ts`, `controllers/reviews.controller.ts`, mounted `POST /api/v1/restaurants/:id/reviews` protected by `requireAuth`. **Backend MVP API is feature-complete:** `7` suites, `62/62` passing; `typecheck` & `build` green.

- `T-16`: Installed `expo-secure-store` (SDK 58), added `services/tokenStorage.ts` (`SecureStore` native / `localStorage` web only), `services/authApi.ts`, `context/AuthContext.tsx` (mount `/auth/me` restore, silent `401` clear, `handleUnauthorized()`), `screens/AuthModalScreen.tsx` (Log In / Sign Up toggle, reason banners, `KeyboardAvoidingView`), wired `AuthProvider` in `App.tsx`, and added `AuthModal` route + compact Discovery auth pill in `RootNavigator.tsx`. Frontend `typecheck` & `10/10` tests green.

- `T-17`: Added `formatRelativeDate` (`utils/format.ts`), `fetchRestaurantDetail`/`fetchRestaurantReviews` (`services/restaurantsApi.ts`), `hooks/useRestaurantDetail.ts` (independent metadata & reviews state + `applyCreatedReview`), `components/ReviewList.tsx`, `screens/RestaurantDetailScreen.tsx` (hero fallback, metadata, badges, `"New"` badge, `renderReviewForm` slot), and wired Discovery card navigation in `RootNavigator.tsx`. Frontend `typecheck` & `10/10` tests green.

- `T-18`: TDD `ReviewForm.test.tsx` (4/4 red → green), `components/ReviewForm.tsx` (1–5 star picker, `0/1000` counter, inline validation, double-submit guard, draft preservation across `AuthModal` & `401 TOKEN_EXPIRED`, success confirmation), `createRestaurantReview()` in `restaurantsApi.ts`, and cross-screen rating/count sync via `RootNavigator.tsx` → `DiscoveryScreen.tsx`. **Milestone 4 complete — entire full-stack MVP is feature-complete!** (`Backend`: `7` suites / `62` tests; `Frontend`: `5` suites / `14` tests — `76/76` green.)

- `T-19`: Backend full regression & edge-case sweep complete — added `dietary` OR union, wrong-secret & malformed auth header checks on `/auth/me`, and invalid `:id` check on `POST /reviews`. Verified `typecheck`, `build`, and `7` suites / `62/62` tests passing with clean worker teardown.
- Bug fix (`DiscoveryScreen.tsx`): Added failing regression test first in `DiscoveryScreen.test.tsx` and implemented an inline error banner with `Retry` above `RestaurantList` when refresh/search fails while `items.length > 0` (keeping loaded cards visible). Frontend: `5` suites, `15/15` passing (`77/77` total).

- `T-20`: Full 10-step Physical Phone + Expo Go smoke test verified and cleared on real hardware (initial load, debounced search incl. `"firewood"`, Filter Modal + active chips + Clear all, sort, infinite scroll, pull-to-refresh, offline error banner + Retry recovery, auth/draft preservation, invalid review validation, live review creation, cross-screen rating sync, reload persistence). **Milestone 5 complete.**

- `docs/REFLECTION.md` completed (Q1–Q6 finalized, including real debugging story Q5 and author-supplied Q6).
- `README.md` finalized with exact setup/test commands, live `curl` examples (incl. `400`/`401`/`404` envelopes), and `demo@localbuka.test` fixture note.

- `T-21`: Embedded all 6 screenshots (`docs/screenshots/01-discovery.jpg`–`06-review-submitted.jpg`) and YouTube walkthrough video link (`https://youtu.be/xxXPlsKiDnA`) in `README.md`, finalized `curl` examples, and completed `docs/REFLECTION.md` (Q1–Q6).

- `T-22`: Cold-clone verification completed against `origin/main` (`639348a`) in a fresh temporary directory following `README.md` verbatim:
  - Backend: `npm install`, `npm run migrate`, double `npm run seed` (idempotent: `55` restaurants, `7` cuisines, `6` dietary options, `3` users, `100` reviews), `npm run typecheck`, `npm run build`, and `npm test` (**7/7 suites, 62/62 passing**). Live `curl` spot-checks against compiled `dist/server.js` verified `/health` (`200`), `/filters` (`200`), `/restaurants?q=firewood&limit=3` (`200`), `?openNow=maybe` (`400 VALIDATION_ERROR`), unauthenticated `POST /reviews` (`401 UNAUTHORIZED`), and `/restaurants/999999` (`404 RESTAURANT_NOT_FOUND`).
  - Frontend: `npm install`, `npm run typecheck`, and `npm test` (**5/5 suites, 15/15 passing** in 13.7s standalone; note: running backend and frontend Jest cold transforms simultaneously caused 2 initial 5s timeouts due to CPU contention, resolved cleanly on standalone re-run).
  - Repository hygiene: `git ls-files` confirmed zero committed `.env`, `.sqlite`, `node_modules`, or build artifacts; all 6 screenshots tracked. **Milestone 6 complete — all tasks `T-01`–`T-22` done.**

- `B-00`: Bonus phase documentation complete (`FR-B1`–`FR-B5` in `docs/SPEC.md`, contracts/middleware/deploy updates in `docs/ARCHITECTURE.md`, Milestone 7 `B-00`–`B-05` & traceability rows in `docs/PLAN.md`, bonus test matrices in `docs/TESTING.md`, `docs/OPERATIONS.md` & `docs/PROBLEM.md` synced, and `ADR-009`–`ADR-013` authored under `docs/decisions/`). Sample JSON responses deferred to `B-05` so every example comes from live verified output.

- `B-01`: Tiered API rate limiting complete (`express-rate-limit@8.7.6`, named import, in-memory store). Added `TRUST_PROXY` env var (default `false`; accepts `"true"` or positive integer hop count e.g. `1`), `ERROR_CODES.RATE_LIMITED`, `backend/src/middleware/rateLimit.ts` (strict `10/15m` on `POST /auth/signup|login`, moderate `20/15m` on `POST /restaurants/:id/reviews` before auth, generous `120/1m` on reads incl. `GET /auth/me`, `/health` exempt, uniform `429` envelope + `RateLimit-*`/`Retry-After`), wired through `createApp` with optional disable/override config, and added TDD `tests/rateLimit.test.ts`. Verified `typecheck`, `build`, **8/8 suites (69/69 passing)**, and live `curl` (`10×401 → 11th 429 RATE_LIMITED`, `/health` still `200`).

- `B-02`: Zero-dependency accessibility & WCAG contrast pass complete. Measured all token contrast pairs: adjusted `star` (`#D97706` → `#B45309`, `5.02:1` on white / `4.66:1` on background) and added `starInactive` (`#78716C`, `4.80:1` on white). Added missing `accessibilityRole="header"`, `accessibilityViewIsModal`, `accessibilityHint`, `accessibilityState` (`selected`/`checked`/`disabled`/`busy`), `accessibilityLiveRegion="polite"` on alert/empty/success leaf `<Text>` nodes (keeping `Retry` buttons independently focusable), hid decorative avatar/card thumbnail from redundant screen-reader stops, relaxed `RestaurantCard` line clamps (`numberOfLines={2}`) for dynamic font scaling, and added RTNL assertions in `DiscoveryScreen.test.tsx` & `ReviewForm.test.tsx`. Frontend: `typecheck` green, **5/5 suites (17/17 passing)**.

- `B-03`: Offline page-1 default Discovery cache complete. Installed `@react-native-async-storage/async-storage@2.2.0` via `npx expo install` (Expo SDK 58 / Expo Go compatible). Added `frontend/src/services/discoveryCache.ts` (`localbuka:discovery_cache:v1`, shape validation, safe corrupt-entry discard), wired default-only persistence and network/timeout offline fallback with `isShowingCachedRef` guard in `useRestaurantsDiscovery.ts`, added accessible warning banner (`"Showing cached results (offline)"` + formatted relative timestamp + `Retry`) in `DiscoveryScreen.tsx`, added isolated `Map`-backed AsyncStorage mock in `frontend/jest.setup.js`, and added TDD `discoveryCache.test.ts` + 3 `FR-B3` tests in `DiscoveryScreen.test.tsx`. Frontend: `typecheck` green, **6/6 suites (25/25 passing)**.

- `B-04`: Sort by distance complete across backend & frontend.
  - Backend: populated realistic deterministic Nigerian coordinates for **all 55** restaurants in `seedData.ts` (keeping DB columns nullable + idempotent coordinate backfill in `seed.ts`), added pure TS Haversine helper (`backend/src/utils/geo.ts`), extended `GET /api/v1/restaurants` with `sort=distance` (`lat`/`lng` required together & strictly bounded), optional `distanceKm` on DTOs when coords provided, 4-decimal canonical hash, and null-last `id ASC` tie-broken cursor pagination. Verified `typecheck`, `build`, **9/9 suites (77/77 passing)**, and local SQLite backfilled (`55/55` coords).
  - Frontend: installed `expo-location` via `npx expo install` (Expo SDK 58 / Expo Go compatible), added `useUserLocation.ts`, `formatDistanceKm`, `"Nearest"` sort option with busy/locating state, `distanceKm` display on `RestaurantCard` & `RestaurantDetailScreen`, and graceful dismissible permission-denied fallback banner in `DiscoveryScreen.tsx`. Added TDD `useUserLocation.test.ts` + 2 `FR-B4` tests in `DiscoveryScreen.test.tsx`. Verified `typecheck` and **7/7 suites (30/30 passing)** (**16 suites, 107/107 total**).

- `B-05`: Railway deployment documentation & live sample JSON complete. Added `backend/railway.json` (compiled start command `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js`, verified cold boot on temp SQLite with `NODE_ENV=production` & `TRUST_PROXY=1`). Recorded live Railway backend URL (`https://localbuka-restaurant-discovery-production.up.railway.app`), `PORT=8080` Public Networking note, and ephemeral SQLite caveat in `README.md` and `docs/`. Added live-verified sample JSON responses alongside `curl` examples in `README.md` (live Railway `200`/`400`/`401`/`404` + `RateLimit-*` headers + `sort=distance` `distanceKm`; local compiled `dist/server.js` `201 /auth/signup`, `201 /reviews`, and `429 RATE_LIMITED`). Replaced all stale Render references with Railway (`ADR-013`). **Milestone 7 (`B-00`–`B-05`) complete — all MVP and bonus tasks done.**

## In Progress
- None — all MVP (`T-01`–`T-22`) and post-MVP bonus (`B-00`–`B-05`) tasks are complete and verified.

## Environment Verified
- Node.js `v24.13.1`, npm `11.10.0`.
- Primary frontend target: **Physical Phone + Expo Go** (`OQ-1`).

## Decisions Made
- Tech stack: TypeScript (`strict: true`), Node.js/Express, SQLite (`better-sqlite3`), Zod, `bcryptjs` + `jsonwebtoken` (`HS256`), React Native (Expo managed workflow) + React Navigation (`ADR-001`, `ADR-002`, `ADR-005`).
- Keyset cursor pagination with `id ASC` tie-breaker (`ADR-003`).
- Transactional rating/review_count recomputation; multiple reviews per user allowed in MVP (`ADR-004`).
- `snake_case` DB columns mapped to `camelCase` API DTOs; uniform error envelope (`ADR-006`).
- Static `is_open_now` boolean and image fallback strategy (`ADR-007`).
- Escaped `LIKE` wildcards across 3 fields + strict `"true"`/`"false"` boolean parsing (`ADR-008`).

## Known Issues / Open Questions
- Resolved (`2026-12-19`): `OQ-1` (Physical Phone + Expo Go), `OQ-2` (8 locally bundled category assets), `OQ-3` (4–6 embedded screenshots + 2–3 min video link), `OQ-8` (`demo@localbuka.test` + `DEMO_USER_PASSWORD` in `.env`).
- Still open (non-blocking defaults documented in `docs/PROBLEM.md` §6): `OQ-4`, `OQ-5`, `OQ-6`, `OQ-7`.
- `docs/REFLECTION.md` Q5 & Q6 are complete.
- `npm audit` reported 18 moderate advisories in dev-only transitive dependencies (`jest`/`ts-jest` chain); 0 vulnerabilities in runtime dependencies.

## Next Steps
1. Owner external checks before sending final submission: confirm GitHub repo visibility (public or shared with reviewers), confirm `https://youtu.be/xxXPlsKiDnA` plays cleanly without login friction, and send reply within the 2-day window.
3. Owner external checks before sending final submission: confirm GitHub repo visibility, confirm `https://youtu.be/xxXPlsKiDnA` plays cleanly without login friction, and send reply within the 2-day window.

## Gotchas
- On Android Emulator, `localhost` points to the emulator itself — use `http://10.0.2.2:4000/api/v1`.
- On a physical phone (Expo Go), use the host LAN IP and verify firewall access on TCP `4000`.
- Never commit `.env` files or `.sqlite` / `.sqlite-wal` / `.sqlite-shm` databases.
