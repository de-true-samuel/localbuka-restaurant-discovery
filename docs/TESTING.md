# TESTING: Strategy, Matrices & Verification

> **Related:** [SPEC.md](SPEC.md) | [PLAN.md](PLAN.md) | [ARCHITECTURE.md](ARCHITECTURE.md)

---

## 1. Testing Principles

- Prioritize **high-signal, deterministic tests** over vanity coverage numbers.
- **Database isolation:** Every backend test suite MUST run against an isolated `:memory:` or temporary SQLite database initialized via `schema.sql` + deterministic fixtures — never against `backend/data/localbuka.sqlite`.
- **Traceability naming:** Group test blocks with requirement IDs (e.g., `describe("FR-4: restaurant search", ...)`).
- **Test-first habit:** Write failing tests from acceptance criteria before implementation; never weaken or delete tests to make broken code pass.

---

## 2. Backend Automated Test Matrix (`backend/tests/`)

| Suite | Req ID | Test Case | Expected Assertion |
| --- | --- | --- | --- |
| `restaurants.test.ts` | `FR-2` | `GET /api/v1/health` | `200` with `{ status: "ok", database: "connected", timestamp }` |
| `restaurants.test.ts` | `FR-3` | `GET /api/v1/filters` | `200` with seeded cuisines, dietary options, and 4 Naira price tiers |
| `restaurants.test.ts` | `FR-4` | Search matches `name` (case-insensitive) | Returns matching restaurant(s) |
| `restaurants.test.ts` | `FR-4` | Search matches `cuisine` name | Returns all restaurants assigned that cuisine (no duplicates) |
| `restaurants.test.ts` | `FR-4` | Search matches `short_description` **only** | Proves all 3 fields are scanned |
| `restaurants.test.ts` | `FR-4`, `NFR-3` | Search with SQL wildcards (`%`, `_`, `\`) | Treated literally; does NOT dump entire table |
| `restaurants.test.ts` | `FR-5` | Multi-value `cuisine` (`?cuisine=jollof,suya-and-grill`) | Returns OR-matched deduplicated union |
| `restaurants.test.ts` | `FR-5` | Combined filters (`cuisine` + `priceTier` + `minRating` + `dietary` + `openNow=true`) | Strict AND intersection across categories |
| `restaurants.test.ts` | `FR-5` | Strict boolean validation (`?openNow=maybe`, `?openNow=1`) | `400 VALIDATION_ERROR` (never coerced via `Boolean()`) |
| `restaurants.test.ts` | `FR-5` | `?openNow=false` | Returns only closed restaurants (`isOpenNow: false`) |
| `restaurants.test.ts` | `FR-5`, `FR-10` | Invalid `priceTier=5`, `minRating=6`, `minRating=""`, `limit=999`, `q` > 100 chars | `400 VALIDATION_ERROR` with `fieldErrors` |
| `restaurants.test.ts` | `FR-5` | Canonical `filterHash` (`?cuisine=jollof,swallow` vs `?cuisine=swallow,jollof`) | Produces identical hash; cursor works across reordered query params |
| `restaurants.test.ts` | `FR-6` | Sorting by `rating` (desc & asc), `deliveryTime` (asc & desc), `price` (asc & desc) | Ordered strictly per comparator; `rating ASC` places `0.0` unreviewed restaurants first |
| `restaurants.test.ts` | `FR-6` | **Cursor pagination across tied values** (`limit=5`) | Traverse all pages: zero duplicates, zero skipped rows, final `nextCursor === null` & `hasMore === false` |
| `restaurants.test.ts` | `FR-6` | Malformed / tampered cursor or reused with different `sort`/`filter` | `400 INVALID_CURSOR` |
| `restaurants.test.ts` | `FR-7` | `GET /api/v1/restaurants/999999` & `/abc` | `404 RESTAURANT_NOT_FOUND` and `400 VALIDATION_ERROR` |
| `restaurants.test.ts` | `FR-10` | Unknown route & malformed JSON body | `404 NOT_FOUND` & `400 INVALID_JSON` |
| `auth.test.ts` | `FR-8`, `NFR-1` | `POST /api/v1/auth/signup` valid payload (`displayName` trimmed before length check) | `201`, `{ token, user }`, DB `password_hash !== plaintext`, `password_hash` omitted from JSON; `" A "` rejected with `400` |
| `auth.test.ts` | `FR-8` | Duplicate email (different casing) | `409 EMAIL_ALREADY_EXISTS` |
| `auth.test.ts` | `FR-8` | Password > 72 characters | `400 VALIDATION_ERROR` |
| `auth.test.ts` | `FR-8` | `POST /api/v1/auth/login` valid vs wrong password vs unknown email | `200` on valid; identical generic `401 INVALID_CREDENTIALS` on both failures |
| `auth.test.ts` | `FR-8`, `NFR-2` | `GET /api/v1/auth/me` valid / missing / expired token | `200` / `401 UNAUTHORIZED` / `401 TOKEN_EXPIRED` |
| `reviews.test.ts` | `FR-9` | `POST /restaurants/:id/reviews` unauthenticated | `401 UNAUTHORIZED` |
| `reviews.test.ts` | `FR-9` | `POST /restaurants/:id/reviews` expired JWT | `401 TOKEN_EXPIRED` |
| `reviews.test.ts` | `FR-9`, `NFR-3` | Client spoofs `userId` in body | Ignored/stripped; saved `review.author.id` strictly equals JWT `sub` |
| `reviews.test.ts` | `FR-9` | Invalid `rating` (`0`, `6`, `3.5`, missing) or blank/whitespace/`>1000` `comment` | `400 VALIDATION_ERROR` with `fieldErrors` |
| `reviews.test.ts` | `FR-9` | Valid review on nonexistent restaurant (`999999`) | `404 RESTAURANT_NOT_FOUND` |
| `reviews.test.ts` | `FR-9` | Valid review submission | `201`, persisted, `restaurants.rating` & `restaurants.review_count` updated atomically |
| `reviews.test.ts` | `FR-7` | `GET /restaurants/:id/reviews` (including cursor pagination & invalid cursor) | Newest-first list; malformed cursor returns `400 INVALID_CURSOR`; never leaks `email` or `passwordHash` |

---

## 3. Frontend Automated Test Matrix (`frontend/__tests__/`)

| Suite | Req ID | Test Case | Expected Assertion |
| --- | --- | --- | --- |
| `useDebounce.test.ts` | `FR-11` | Rapid updates within 300ms (`jest.useFakeTimers()`) | Value unchanged before 300ms; updates once after 300ms idle |
| `DiscoveryScreen.test.tsx` | `FR-12` | Initial loading state | Renders `LoadingView` while request is pending |
| `DiscoveryScreen.test.tsx` | `FR-12` | Empty results (`data: []`) | Renders `EmptyView`; tapping `Clear All Filters` resets query/filters and re-fetches |
| `DiscoveryScreen.test.tsx` | `FR-12`, `NFR-6` | Network / API unreachable error | Renders `ErrorView`; tapping `Retry` triggers a fresh fetch |
| `DiscoveryScreen.test.tsx` | `FR-12` | Unknown `asset://` image key fallback | Resolves safely to bundled `default.png` fallback without crashing |
| `ReviewForm.test.tsx` | `FR-14` | Submit with missing rating or whitespace-only comment | Inline validation error displayed; API is NOT called |
| `ReviewForm.test.tsx` | `FR-14` | Backend returns `401 TOKEN_EXPIRED` | Calls `onUnauthorized` / opens auth flow while **preserving draft comment & rating** |

---

## 3B. Post-MVP Bonus Test Matrices (`B-01`–`B-05`)

### Backend Bonus Tests
| Suite | Req ID | Test Case | Expected Assertion |
| --- | --- | --- | --- |
| `rateLimit.test.ts` | `FR-B1` | `/api/v1/health` under heavy burst | Always returns `200`, never `429` |
| `rateLimit.test.ts` | `FR-B1` | `/auth/login`, `POST /reviews`, `GET /restaurants` exceed tier limit | Returns `429` with `{ error: { code: "RATE_LIMITED", message, requestId } }` + `Retry-After` / `RateLimit-*` headers |
| `rateLimit.test.ts` | `FR-B1` | `TRUST_PROXY` env parsing & IP resolution | Respects `false` (default) vs `1` reverse-proxy hop |
| `seedData.test.ts` | `FR-B4` | All 55 restaurants have deterministic coordinates | `latitude` in `-90..90`, `longitude` in `-180..180`, zero `null`s in seed |
| `geo.test.ts` | `FR-B4` | `haversineDistanceKm` accuracy & symmetry | Matches known Lagos landmark distances rounded to 1 decimal |
| `restaurants.test.ts` | `FR-B4` | `sort=distance` with valid `lat`/`lng` | Returns `distanceKm`, orders ASC (or DESC), `null` coords last, tie-breaks `id ASC` |
| `restaurants.test.ts` | `FR-B4` | Missing/partial/empty/out-of-range `lat`/`lng` | Returns `400 VALIDATION_ERROR` with `fieldErrors` |
| `restaurants.test.ts` | `FR-B4` | Cursor pagination with `sort=distance` & 4-decimal hash | Zero duplicates/skips across pages; changed coordinates reject cursor (`400 INVALID_CURSOR`) |

### Frontend Bonus Tests
| Suite | Req ID | Test Case | Expected Assertion |
| --- | --- | --- | --- |
| `DiscoveryScreen.test.tsx`, `ReviewForm.test.tsx` | `FR-B2` | Accessibility roles/labels/states & live regions | Key interactive controls, 1–5 star picker, and banners expose required a11y props |
| `discoveryCache.test.ts` | `FR-B3` | Write/read/corrupt-JSON handling | Saves `{ items, savedAt }`; ignores corrupt/incomplete payloads cleanly |
| `DiscoveryScreen.test.tsx` | `FR-B3` | Initial offline/timeout error with valid cache | Displays cached cards + `"Showing cached results (offline)"` + timestamp + working Retry |
| `DiscoveryScreen.test.tsx` | `FR-B3` | Filtered/paginated responses | Do NOT overwrite default page-1 cache; non-network `500` shows `ErrorView` |
| `DiscoveryScreen.test.tsx` / `useUserLocation.test.ts` | `FR-B4` | Permission granted vs denied / failure | Granted triggers `sort=distance` & shows `distanceKm`; denied shows non-blocking message and keeps other sorts working |

### Manual Bonus Spot-Checks
1. Hit `/auth/login` past limit against local server → verify `429 RATE_LIMITED` envelope & `Retry-After` header; verify `/health` still returns `200`.
2. Toggle dynamic font scale on device & inspect key screens (Discovery, FilterModal, Detail, AuthModal) for clipping/contrast.
3. Load default Discovery online → stop backend → relaunch → verify cached cards + `"Showing cached results (offline)"` banner + timestamp + Retry recovery.
4. Tap **Nearest** → verify permission prompt, `km` labels on cards/detail, and graceful fallback when location permission is denied.
5. After `B-05` Railway deploy → verify live HTTPS `/api/v1/health`, `/api/v1/filters`, `/api/v1/restaurants`, `sort=distance`, error envelopes, and `RateLimit-*` headers.

---

## 4. Manual End-to-End Smoke Test (2–3 Min Demo Script)

Run against the live backend before finalizing submission:

1. Launch app → confirm initial loading indicator transitions cleanly to real API restaurant cards.
2. Type a search term (e.g., `"jollof"` or description-only `"firewood"`) → confirm debounced request updates list.
3. Open **Filters** modal → select multiple cuisines + a price tier (`₦₦`) + rating (`4.0+`) + `Open now` → tap **Apply**.
4. Verify removable active chips appear → remove one chip → confirm list updates → tap **Clear all**.
5. Switch **Sort** (`Top Rated` → `Fastest` → `Lowest Price`) → confirm ordering changes.
6. Scroll through multiple pages → confirm infinite scroll loads next pages with zero duplicates.
7. Pull down to refresh → confirm refresh indicator completes cleanly.
8. Stop backend server (or simulate offline) → trigger refresh/search → confirm friendly `ErrorView` with **Retry** → restart backend → tap **Retry** → confirm recovery.
9. Open a restaurant detail screen → tap **Sign in to review** → sign up a new account (or log in).
10. Test invalid/empty review validation → submit a valid 5-star review → confirm review appears immediately and rating/count updates → return to Discovery and confirm card reflects updated rating/count → reload app and confirm persistence.

---

## 5. Verification Ladder & Diff Review Checklist

Before marking any task complete:

1. **Runs cleanly:** App/server starts without runtime errors.
2. **Checks pass:** `npm test` and `npm run typecheck` pass in both modified packages.
3. **Spec verified:** Happy paths **and** invalid/edge cases checked manually (`curl` / UI).
4. **Clean diff:** No unrelated changes, no weakened/deleted tests, no `TODO`/stubs/mock arrays, no silently swallowed `catch {}` blocks, no hardcoded secrets, no unexplained dependencies, no string-interpolated SQL.
5. **Traceability updated:** `docs/PLAN.md` statuses and `docs/PROGRESS.md` reflect reality.

---

## 6. Master Acceptance Criteria Checklist

**Architecture & Code Quality (25%)**
- [ ] Clean `backend/` and `frontend/` structure with strict layered boundaries.
- [ ] TypeScript `strict: true` passes with zero `tsc --noEmit` errors in both packages.
- [ ] Normalized DB schema with `snake_case` columns mapped cleanly to `camelCase` DTOs.

**End-to-End Integration (25%)**
- [ ] Frontend loads 100% of restaurant and review data from the live API (zero mock arrays).
- [ ] Pagination, search, combined filters, sorting, signup/login, `/auth/me`, and review submission work end to end.
- [ ] Uniform `{ error: { code, message, fieldErrors?, requestId? } }` envelope handled across both layers.

**User Experience & State Handling (20%)**
- [ ] Search input debounces (~300ms) and cancels stale requests via `AbortController`.
- [ ] Filter modal, removable active chips, `Clear all`, and sort controls work smoothly.
- [ ] Virtualized `FlatList` supports infinite scroll, pull-to-refresh, and pagination retry footer.
- [ ] Loading, empty (Clear Filters), unreachable API error (Retry), and expired-token recovery (draft preserved) all verified.

**Testing & Reliability (15%)**
- [ ] Backend tests pass covering search (3 fields), combined filters, strict validation, cursor ties, auth hashing/login, and review auth/validation/aggregates.
- [ ] Frontend tests pass covering `useDebounce`, Discovery states, and `ReviewForm` validation/`401` draft preservation.
- [ ] Passwords hashed, JWT secret loaded from env (fail-fast), zero secrets committed.

**Communication & Reflection (15%)**
- [ ] `README.md` has verified setup steps, networking table, `curl` examples, and screenshots/2–3 min video.
- [ ] `docs/REFLECTION.md` answers all 6 required questions honestly and concisely (1–2 pages).
