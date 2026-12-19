# SPEC: LocalBuka Restaurant Discovery

> **Phase:** 1 — Specification (Single Source of Truth for **WHAT**)  
> **Status:** Complete baseline; open questions in §8 should be confirmed before affected tasks start.  
> **Previous:** [PROBLEM.md](PROBLEM.md) | **Next:** [ARCHITECTURE.md](ARCHITECTURE.md) | **Plan:** [PLAN.md](PLAN.md)

---

## 1. Purpose

Deliver an end-to-end Restaurant Discovery feature for LocalBuka consisting of a REST API + SQLite database with authentication and persisted reviews, paired with a React Native (Expo) mobile client. All data rendered in the UI must come from the live API. This document defines testable functional requirements (`FR-*`) and non-functional requirements (`NFR-*`) with acceptance criteria covering happy paths, boundary conditions, and error cases.

---

## 2. Scope Summary

### In Scope (MVP)
- Normalized SQLite schema + idempotent migration and seed script with 55 Nigerian restaurants, cuisines, dietary options, reviews, and 3 reviewer accounts.
- REST API under `/api/v1`: `/health`, `/filters`, `/restaurants`, `/restaurants/:id`, `/restaurants/:id/reviews`, `/auth/signup`, `/auth/login`, `/auth/me`, and `POST /restaurants/:id/reviews`.
- Mobile Discovery Screen, Restaurant Detail Screen, and Auth Modal Screen with complete UX state handling.
- Automated backend and frontend test suites, `README.md` with setup + `curl` examples, screenshots/video, and `docs/REFLECTION.md`.

### Out of Scope (Explicit Exclusions)
- Cart, checkout, payments, and order tracking.
- Admin dashboard, restaurant onboarding/editing, or review moderation UI.
- Email verification, password reset flows, OAuth/social login, and photo uploads.
- Mock data arrays, stubbed API calls, `TODO` placeholders in MVP paths, or silently swallowed errors.

### Post-MVP Bonus Phase (`B-00`–`B-05`, Unlocked After `T-22`)
With all MVP requirements (`FR-1`..`FR-15`, `NFR-1`..`NFR-10`) verified green and cold-clone tested (`T-22`), the 5 optional post-MVP bonuses are formally specified below as **`FR-B1`–`FR-B5`**:
- `FR-B1` Tiered API rate limiting (`B-01`)
- `FR-B2` Zero-dependency accessibility & WCAG contrast pass (`B-02`)
- `FR-B3` Offline page-1 default Discovery cache via AsyncStorage (`B-03`)
- `FR-B4` Distance sort via Haversine math & `expo-location` (`B-04`)
- `FR-B5` Cloud backend deployment via Railway (`B-05`)

---

## 3. Users & Roles

- **Guest Diner:** Can browse, search, filter, sort, paginate, view restaurant details and reviews. Prompted to sign in when submitting a review.
- **Authenticated Diner:** Holds a valid Bearer JWT. Can perform all guest actions plus submit reviews attributed strictly to their JWT `sub`.
- **Technical Reviewer:** Sets up and tests the repo locally using `README.md` and evaluates code quality, integration, UX, tests, and reflection.

---

## 4. Functional Requirements

Each requirement has a stable ID (`FR-1`..`FR-15`) linked to tasks in [PLAN.md](PLAN.md) and tests in [TESTING.md](TESTING.md).

---

### FR-1: Deterministic Database Migration & Seeding
The system initializes a normalized SQLite schema and seeds 55 realistic Nigerian restaurants idempotently.

- **Acceptance Criteria:**
  - **Scenario: Fresh migration & seed**
    - Given an empty database file (or `:memory:`)
    - When `npm run migrate && npm run seed` runs
    - Then all 7 tables (`restaurants`, `cuisines`, `restaurant_cuisines`, `dietary_options`, `restaurant_dietary_options`, `users`, `reviews`) and indexes exist
    - And exactly 55 restaurants exist across all 4 price tiers (`1..4`), all 7 required cuisines (each assigned to >= 6 restaurants), 6 dietary options, Nigerian neighborhoods/cities, ~75% open / ~25% closed
    - And deliberate ties exist across `rating`, `delivery_time_minutes`, and `price_tier`
    - And >= 3 restaurants have `0` reviews (`rating = 0.0`, `review_count = 0`)
    - And >= 3 restaurants contain unique searchable keywords **only** in `short_description`
    - And 3 reviewer accounts exist with `bcryptjs`-hashed passwords (never plaintext), including the local-dev demo account `demo@localbuka.test` seeded from `DEMO_USER_PASSWORD` in `.env`
    - And `restaurants.image_url` stores deterministic `asset://<slug>` category keys matching the 7 core cuisines (or `asset://default`)
  - **Scenario: Idempotent re-run**
    - Given migration and seed have already completed once
    - When `npm run migrate && npm run seed` runs a second time
    - Then no errors occur and row counts do not duplicate
  - **Scenario: Referential integrity**
    - Given `PRAGMA foreign_keys = ON`
    - When attempting to insert a review referencing a nonexistent `restaurant_id` or `user_id`
    - Then SQLite rejects the insert

---

### FR-2: Service Health Check (`GET /api/v1/health`)
Clients and reviewers can check API liveness and database connectivity.

- **Acceptance Criteria:**
  - **Scenario: Healthy service**
    - Given the backend is running and SQLite responds to a ping query
    - When `GET /api/v1/health` is requested
    - Then it returns `200 OK` with `{ status: "ok", database: "connected", timestamp: "<ISO-8601 UTC>" }`
  - **Scenario: Database unavailable**
    - Given the database query fails
    - When `GET /api/v1/health` is requested
    - Then it returns `503 Service Unavailable`

---

### FR-3: Filter Metadata (`GET /api/v1/filters`)
Clients fetch canonical filter options directly from the database so UI options never drift from seeded values.

- **Acceptance Criteria:**
  - **Scenario: Retrieve metadata**
    - Given the database is seeded
    - When `GET /api/v1/filters` is requested
    - Then it returns `200 OK` with `cuisines` (`{ slug, name }[]`), `dietaryOptions` (`{ slug, name }[]`), and `priceTiers` (`{ tier, label, shortLabel }[]` for tiers `1..4` in Naira)

---

### FR-4: Restaurant Search (`GET /api/v1/restaurants?q=...`)
Users can search across restaurant name, cuisine name, and short description.

- **Acceptance Criteria:**
  - **Scenario: Case-insensitive match across 3 fields**
    - Given restaurants exist matching query `q` in `name`, in `cuisine` name, or **only** in `short_description`
    - When `GET /api/v1/restaurants?q=<term>` is requested
    - Then all matching restaurants are returned (deduplicated even if a restaurant has multiple cuisines)
    - And `neighborhood` / `city` are **not** scanned by `q` in MVP
  - **Scenario: SQL wildcard characters**
    - Given a query contains `%`, `_`, or `\`
    - When `GET /api/v1/restaurants?q=%` is requested
    - Then wildcard characters are escaped literally using `LIKE ... ESCAPE '\'` and do NOT match all rows
  - **Scenario: Excessively long query**
    - Given `q` exceeds 100 characters after trimming
    - When `GET /api/v1/restaurants` is requested
    - Then it returns `400 VALIDATION_ERROR` with `fieldErrors`
  - **Scenario: Whitespace-only query**
    - Given `q` is `"   "` (whitespace only)
    - When trimmed to empty string
    - Then it is treated as no search filter

---

### FR-5: Combinable Restaurant Filters (`GET /api/v1/restaurants`)
Users can combine multiple filter categories accurately.

- **Filter Semantics:**
  - Within `cuisine` (comma-separated or repeated): **OR** match by normalized `slug` or case-insensitive `name`.
  - Within `priceTier` (comma-separated or repeated integers `1..4`): **OR** match.
  - Within `dietary` (comma-separated or repeated slugs/names): **OR** match.
  - Across categories (`q`, `cuisine`, `priceTier`, `minRating`, `dietary`, `openNow`): **AND** intersection.
- **Acceptance Criteria:**
  - **Scenario: Multi-value cuisine**
    - Given restaurants tagged `jollof` and restaurants tagged `suya-and-grill`
    - When `?cuisine=jollof,suya-and-grill` (or repeated `?cuisine=jollof&cuisine=suya-and-grill`) is requested
    - Then it returns the deduplicated union of both cuisines
  - **Scenario: Combined filters**
    - Given `?cuisine=nigerian&priceTier=2&minRating=4.0&dietary=halal&openNow=true`
    - When requested
    - Then every returned restaurant satisfies ALL 5 conditions simultaneously
  - **Scenario: Strict boolean validation for `openNow`**
    - Given `?openNow=maybe`, `?openNow=1`, or `?openNow=`
    - When requested
    - Then it returns `400 VALIDATION_ERROR` (never coerced via `Boolean("false")`)
    - And `?openNow=false` returns **only** closed restaurants (`isOpenNow: false`)
  - **Scenario: Canonical filter hash invariance**
    - Given `?cuisine=jollof,swallow` and `?cuisine=swallow,jollof` (or different casing/whitespace)
    - When computing `filterHash` for cursor validation
    - Then both requests canonicalize filter arrays (trimmed, lowercased, deduplicated, sorted) and produce the **same** `filterHash`
  - **Scenario: Invalid numeric bounds**
    - Given `priceTier=5`, `priceTier=abc`, `minRating=6`, `minRating=-1`, or `minRating=""`
    - When requested
    - Then it returns `400 VALIDATION_ERROR` with `fieldErrors`

---

### FR-6: Deterministic Sorting & Cursor Pagination (`GET /api/v1/restaurants`)
Users browse results sorted reliably and paginated via opaque keyset cursors with zero duplicates or skipped rows.

- **Acceptance Criteria:**
  - **Scenario: Valid sort options & default orders**
    - `sort=rating` (default) defaults to `order=desc`
    - `sort=deliveryTime` defaults to `order=asc`
    - `sort=price` defaults to `order=asc`
    - Explicit overrides (`rating&order=asc`, `deliveryTime&order=desc`, `price&order=desc`) are supported with `id ASC` tie-breaking in all 6 combinations
    - When `sort=rating&order=asc`, unreviewed `"New"` restaurants (`rating = 0.0`) appear first (ordered by `id ASC`)
    - Unknown `sort` or `order` values return `400 VALIDATION_ERROR`
  - **Scenario: Limit validation**
    - Default `limit` is `12`; valid integer range is `1..50`
    - `limit=0`, `limit=999`, or `limit=abc` returns `400 VALIDATION_ERROR`
  - **Scenario: Tie-broken cursor traversal**
    - Given multiple restaurants share identical `rating` (e.g., `4.5`), `delivery_time_minutes` (e.g., `30`), or `price_tier`
    - When traversing all pages with `limit=5` using `pageInfo.nextCursor`
    - Then every matching restaurant appears **exactly once** (zero duplicates, zero skipped rows)
    - And the final page returns `pageInfo.nextCursor === null` and `pageInfo.hasMore === false`
  - **Scenario: Tampered or mismatched cursor**
    - Given a malformed Base64URL cursor OR a valid cursor reused after changing `sort`, `order`, or any active filter
    - When requested
    - Then it returns `400 INVALID_CURSOR`

---

### FR-7: Restaurant Details & Paginated Reviews (`GET /api/v1/restaurants/:id`, `/reviews`)
Users view full restaurant metadata and newest-first paginated reviews without leaking author emails or password hashes.

- **Acceptance Criteria:**
  - **Scenario: Valid restaurant ID**
    - Given restaurant `id` exists
    - When `GET /api/v1/restaurants/:id` is requested
    - Then it returns `200 OK` with full restaurant DTO (`camelCase`, including `createdAt`, `latitude`, `longitude`)
  - **Scenario: Invalid or missing restaurant ID**
    - `GET /api/v1/restaurants/abc` or `/0` or `/-1` returns `400 VALIDATION_ERROR`
    - `GET /api/v1/restaurants/999999` returns `404 RESTAURANT_NOT_FOUND`
  - **Scenario: Paginated reviews**
    - Given restaurant `id` exists
    - When `GET /api/v1/restaurants/:id/reviews?limit=20&cursor=...` is requested
    - Then it returns `200 OK` with reviews ordered `created_at DESC, id DESC` and `pageInfo`
    - And review cursors encode `{ v: 1, createdAt, id }` as Base64URL; malformed or tampered cursors return `400 INVALID_CURSOR`
    - And every review's `author` contains **only** `{ id, displayName }` (never `email` or `passwordHash`)
  - **Scenario: Restaurant with zero reviews**
    - Given restaurant `id` exists with no reviews
    - When `GET /api/v1/restaurants/:id/reviews` is requested
    - Then it returns `200 OK` with `data: []`, `pageInfo: { nextCursor: null, hasMore: false, limit: 20 }`

---

### FR-8: User Authentication (`signup`, `login`, `me`)
Users can register accounts, log in, and restore sessions using hashed passwords and signed Bearer JWTs.

- **Acceptance Criteria:**
  - **Scenario: Valid signup**
    - Given `{ displayName: string (trimmed first, then 2..60 chars), email: valid email (trimmed & lowercased before validation), password: 8..72 chars }`
    - When `POST /api/v1/auth/signup` is called
    - Then it returns `201 Created` with `{ token, user: { id, displayName, email, createdAt } }`
    - And `password_hash` is stored via `bcryptjs` (cost 10) and omitted from JSON
  - **Scenario: Duplicate email (case-insensitive)**
    - Given `amina@example.com` already exists
    - When signing up with `AMINA@example.com`
    - Then it returns `409 EMAIL_ALREADY_EXISTS`
  - **Scenario: Login validation & enumeration protection**
    - Valid email + password returns `200 OK` with `{ token, user }`
    - Wrong password OR unknown email returns the **exact same generic `401 INVALID_CREDENTIALS`** (`"Invalid email or password"`)
  - **Scenario: Password over 72 characters**
    - Returns `400 VALIDATION_ERROR` (prevents bcrypt 72-byte truncation DoS)
  - **Scenario: Session restoration (`GET /api/v1/auth/me`)**
    - Valid Bearer JWT returns `200 OK` with `{ user }`
    - Missing/malformed token returns `401 UNAUTHORIZED`
    - Expired token returns `401 TOKEN_EXPIRED`

---

### FR-9: Authenticated Review Submission (`POST /api/v1/restaurants/:id/reviews`)
Authenticated users submit reviews whose author identity comes solely from the verified JWT, updating restaurant aggregates atomically.

- **Acceptance Criteria:**
  - **Scenario: Unauthenticated or expired token**
    - Missing/malformed Authorization header returns `401 UNAUTHORIZED`
    - Expired JWT returns `401 TOKEN_EXPIRED`
  - **Scenario: Valid review submission**
    - Given a valid JWT and `{ rating: 5, comment: "Great smoky jollof!" }`
    - When `POST /api/v1/restaurants/:id/reviews` is called
    - Then inside a **single SQLite transaction**, the review is inserted and `restaurants.review_count` and `restaurants.rating` (rounded to 1 decimal) are recomputed from `reviews`
    - And concurrent review submissions within the API process serialize cleanly via `better-sqlite3` synchronous transactions in WAL mode
    - And it returns `201 Created` with `{ review, restaurantSummary: { id, rating, reviewCount } }`
  - **Scenario: Identity spoofing attempt**
    - Given the request body includes `userId: 1`, `author: { id: 1 }`, or `createdAt`
    - When `POST /api/v1/restaurants/:id/reviews` is called by user `4`
    - Then client-supplied identity fields are ignored/stripped and saved `review.author.id` strictly equals `4` (from JWT `sub`)
  - **Scenario: Validation errors**
    - `rating` of `0`, `6`, `3.5`, or missing returns `400 VALIDATION_ERROR` with `fieldErrors`
    - Empty, whitespace-only, or `> 1000` char `comment` returns `400 VALIDATION_ERROR` with `fieldErrors`
  - **Scenario: Unknown restaurant**
    - Valid payload targeting `/restaurants/999999/reviews` returns `404 RESTAURANT_NOT_FOUND`

---

### FR-10: Uniform Error Handling & Input Safety
All non-2xx API responses share one predictable JSON error envelope.

- **Acceptance Criteria:**
  - Every error returns `{ error: { code, message, fieldErrors?, requestId } }`.
  - Malformed JSON body returns `400 INVALID_JSON`.
  - Unknown route returns `404 NOT_FOUND`.
  - Unhandled exception returns `500 INTERNAL_ERROR` with a safe generic message (stack trace logged server-side only).
  - Request body size over `100kb` is rejected.

---

### FR-11: Mobile Discovery Screen — Search, Filters & Sort
Users interactively search, filter, and sort live API results.

- **Acceptance Criteria:**
  - Search input debounces **300ms** (`useDebounce`) before triggering a request and includes a clear (`×`) button.
  - While typing `< 300ms`, the existing list stays visible (no blank flash).
  - Rapid search/filter changes abort the prior in-flight discovery request (`AbortController`) and reset `cursor` to `null`.
  - Filter Modal uses **draft-vs-apply**: edits inside the modal do not fire API calls until **Apply** is tapped; **Reset** resets drafts; closing without applying discards drafts.
  - Filter options come from `GET /api/v1/filters`.
  - Active filters render as horizontally scrollable removable chips plus a **Clear all** chip.
  - Sort control switches cleanly between `Top Rated` (`rating desc`), `Fastest` (`deliveryTime asc`), and `Lowest Price` (`price asc`).

---

### FR-12: Mobile Discovery Screen — Virtualized List & State Handling
Users scroll seamlessly and recover cleanly from empty or failing network states.

- **Acceptance Criteria:**
  - Uses virtualized `FlatList` with `keyExtractor`, `onEndReachedThreshold={0.4}`, `RefreshControl`, `ListEmptyComponent`, and `ListFooterComponent`.
  - Appended pages are deduplicated by `id` and guarded by an in-flight ref lock (`isFetchingNextRef`).
  - Restaurants with `reviewCount === 0` display `"New"` instead of `0.0`.
  - Restaurant images map `asset://<slug>` keys to the 8 locally bundled assets in `frontend/assets/` (7 core cuisines + 1 generic fallback); unknown keys or `onError` events fall back cleanly to the bundled default asset (never blank boxes).
  - **Initial loading:** shows centered `LoadingView`.
  - **Empty results:** shows `EmptyView` with working `Clear All Filters` button.
  - **Initial API failure / 10s timeout:** shows `ErrorView` with working `Retry` button.
  - **Page 2+ failure:** keeps page 1 items visible and shows inline footer error + `Retry` button.
  - **Pull-to-refresh:** keeps existing items visible until fresh page 1 replaces them.

---

### FR-13: Restaurant Detail Screen & Cross-Screen Rating Sync
Users inspect details, read reviews, and see updates reflected back in the Discovery list.

- **Acceptance Criteria:**
  - Displays hero image (with fallback), name, open/closed badge, rating (or `"New"`), review count, price tier symbol + Naira range, neighborhood/city, delivery time, cuisines, dietary badges, and reviews list.
  - Reviews list manages its own loading, empty, and error/retry states independently of metadata.
  - On successful review submission (`201`), the new review is prepended immediately, local `rating` and `reviewCount` update from `restaurantSummary`, and navigating back to Discovery immediately displays the updated card rating/count **without resetting scroll position**.

---

### FR-14: Review Form Validation & Expired-Token Draft Preservation
Users receive immediate inline validation feedback and never lose their draft when unauthenticated or when a JWT expires.

- **Acceptance Criteria:**
  - Interactive 1–5 star picker + multiline comment input with live `0/1000` counter.
  - Client-side validation rejects missing rating or whitespace-only/`>1000` char comment inline **without** calling the API.
  - Submit button is disabled while `isSubmitting` is true (prevents double-submit).
  - Unauthenticated users see a `"Sign in to review"` CTA that opens `AuthModal` while **preserving draft rating & comment**.
  - When `POST /reviews` returns `401 TOKEN_EXPIRED`, `AuthContext.handleUnauthorized()` clears the expired token, opens `AuthModal` with banner `"Your session has expired. Please log in again."`, and **preserves the draft rating & comment** for submission after login.
  - When `POST /reviews` returns `400 VALIDATION_ERROR`, inline `fieldErrors` appear and the form stays populated.

---

### FR-15: Auth Modal & Session Lifecycle
Users sign up, log in, log out, and restore sessions cleanly.

- **Acceptance Criteria:**
  - On app mount, `AuthContext` reads the stored token and calls `GET /api/v1/auth/me`.
  - If `/auth/me` returns `401`, the client silently clears the stored token and boots as a guest without crashing.
  - Login/signup modal supports toggling between Log In and Sign Up, shows inline/server errors clearly, and returns cleanly to the previous screen (closing modal) on success.
  - Logout clears stored token and resets auth state immediately.

---

## 4B. Post-MVP Bonus Requirements (`FR-B1`–`FR-B5`)

These requirements are implemented strictly **one task at a time** (`B-01`–`B-05`) after the completed MVP baseline (`T-01`–`T-22`), without weakening or removing existing MVP tests.

---

### FR-B1: Tiered API Rate Limiting (`B-01`)
The backend protects public and sensitive endpoints against rapid flooding using in-memory IP rate limiters (`express-rate-limit`), returning the uniform error envelope (`ADR-009`).

- **Acceptance Criteria:**
  - **Scenario: Health endpoint exempt**
    - Given repeated requests exceed all route rate limits
    - When `GET /api/v1/health` is requested
    - Then it always returns `200 OK` (or `503` if DB is down) and is never blocked with `429`
  - **Scenario: Tiered limits exceeded**
    - Given an IP exceeds the configured window limit on:
      - `/api/v1/auth/signup` or `/api/v1/auth/login` (strict default: `10 req / 15 min`),
      - `POST /api/v1/restaurants/:id/reviews` (moderate default: `20 req / 15 min`), or
      - `GET /api/v1/restaurants*` or `GET /api/v1/filters` (generous default: `120 req / 1 min`)
    - When the next request arrives in that window
    - Then the API returns `429 Too Many Requests` with `{ error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later.", requestId } }`
    - And standard `RateLimit-*` and `Retry-After` headers are included
  - **Scenario: Reverse-proxy IP configuration**
    - Given `TRUST_PROXY` env var is unset or `false`
    - Then Express does not trust spoofed `X-Forwarded-For` headers
    - Given `TRUST_PROXY=1` (e.g., Railway deployment)
    - Then Express trusts the first reverse-proxy hop when resolving client IP
  - **Scenario: Isolated tests**
    - Given `createApp` accepts configurable/disableable rate-limit options
    - When existing MVP suites run, no test fails or flakes due to rate limiting

---

### FR-B2: Accessibility & WCAG Contrast Pass (`B-02`)
All screens, interactive controls, and theme tokens meet WCAG AA baseline contrast and screen-reader semantics with zero new dependencies (`ADR-010`).

- **Acceptance Criteria:**
  - **Scenario: Color contrast compliance**
    - Given foreground/background token pairs in `frontend/src/theme/tokens.ts` and inline component styles
    - Then normal text achieves `>= 4.5:1` contrast and large text achieves `>= 3:1` contrast (failing pairs adjusted minimally)
  - **Scenario: Screen-reader semantics & live regions**
    - Given any interactive control across `SearchHeader`, `FilterControlsBar`, `FilterModal`, `ActiveFilterChips`, `RestaurantCard`, `StateViews`, `ReviewList`, `ReviewForm`, `DiscoveryScreen`, `RestaurantDetailScreen`, and `AuthModalScreen`
    - Then it declares appropriate `accessibilityRole`, `accessibilityLabel`, and `accessibilityHint` / `accessibilityState` (`selected`, `disabled`, `busy`, `checked`)
    - And the 1–5 star picker exposes descriptive labels for every star (e.g., `"Rate 4 out of 5 stars"`)
    - And error, empty, offline/cache, and success banners set `accessibilityLiveRegion="polite"`
  - **Scenario: Touch targets & font scaling**
    - Given interactive buttons/chips/controls
    - Then touch targets remain `>= 44pt` and dynamic font scaling does not clip visible text

---

### FR-B3: Offline Support — Cached Page 1 Default Discovery (`B-03`)
Returning users who lose connectivity on launch still see the last successful default page-1 Discovery list clearly labeled as stale/offline (`ADR-011`).

- **Acceptance Criteria:**
  - **Scenario: Cache write on default page 1**
    - Given `GET /api/v1/restaurants` succeeds for the unfiltered default query (`q` empty, zero active filters, default sort `rating desc`, `cursor` null)
    - Then `discoveryCache.ts` persists `{ items, savedAt }` in `@react-native-async-storage/async-storage`
  - **Scenario: Filtered/paginated queries do not overwrite cache**
    - Given a user searches (`q="suya"`), applies filters, changes sort, or loads page 2+
    - When that response succeeds
    - Then the default page-1 offline cache is **not** overwritten
  - **Scenario: Offline/timeout recovery using cache**
    - Given initial Discovery load fails with a network or timeout error (`isNetworkError === true`) and a valid cached snapshot exists
    - When Discovery renders
    - Then cached restaurant cards are displayed alongside an accessible banner (`accessibilityLiveRegion="polite"`) reading `"Showing cached results (offline)"`, a formatted relative timestamp, and a working **Retry** button
    - And cached results are never silently presented as live API data
  - **Scenario: No cache or non-network error**
    - Given no valid cache exists (or the API returned a `4xx`/`5xx` server error)
    - Then Discovery renders the standard `ErrorView` with **Retry**
  - **Scenario: Corrupt cache entry**
    - Given stored cache JSON is malformed or missing required fields
    - Then `discoveryCache.ts` ignores it cleanly without crashing the app

---

### FR-B4: Sort by Distance & Device Location (`B-04`)
Users can sort Discovery results by `"Nearest"` using foreground device location and Haversine distance against seeded Nigerian coordinates (`ADR-012`).

- **Acceptance Criteria:**
  - **Scenario: Complete deterministic seed coordinates**
    - Given `npm run seed` runs
    - Then **all 55** restaurants have realistic deterministic Nigerian `latitude`/`longitude` coordinates anchored to their neighborhood centers (with small deterministic offsets); DB columns remain nullable for portability
  - **Scenario: Valid `sort=distance` request**
    - Given `?sort=distance&lat=6.4474&lng=3.4723` (default `order=asc`)
    - When `GET /api/v1/restaurants` is requested
    - Then each returned restaurant DTO includes `distanceKm` (number rounded to 1 decimal place)
    - And rows are ordered by `distanceKm ASC`, placing any `null`-coordinate restaurants **last**, tie-broken deterministically by `id ASC`
    - And `order=desc` orders farthest-first (still placing `null` coordinates last and tie-breaking by `id ASC`)
  - **Scenario: Optional `distanceKm` on non-distance sorts**
    - Given valid `lat` and `lng` are provided alongside `sort=rating|deliveryTime|price`
    - Then each restaurant DTO with non-null coords includes `distanceKm` while keeping the requested sort order
  - **Scenario: Strict validation on `lat`/`lng`**
    - Given `sort=distance` without `lat`/`lng`, OR only one of `lat`/`lng` supplied, OR empty string, OR `NaN`, OR `lat` outside `-90..90`, OR `lng` outside `-180..180`
    - When requested
    - Then the API returns `400 VALIDATION_ERROR` with descriptive `fieldErrors`
  - **Scenario: Canonical coordinate hashing & cursor pagination**
    - Given `lat`/`lng` are rounded consistently to `4` decimal places in `filterHash`
    - When traversing pages via `nextCursor`
    - Then every restaurant appears exactly once with zero duplicates/skips; changing coordinates or sort invalidates the cursor (`400 INVALID_CURSOR`)
  - **Scenario: Mobile permission & fallback**
    - Given the user taps `"Nearest"` in `FilterControlsBar`
    - When foreground location permission is granted
    - Then `useUserLocation` fetches current position, triggers `sort=distance&lat=...&lng=...`, and cards/detail display formatted distance (e.g., `2.4 km`)
    - When permission is denied or location lookup fails
    - Then the app shows a clear non-blocking message and keeps `Top Rated` / `Fastest` / `Lowest Price` working normally

---

### FR-B5: Cloud Backend Deployment on Railway (`B-05`)
The backend ships reproducible Railway deployment configuration and a verified live HTTPS URL with clear ephemeral-SQLite documentation (`ADR-013`).

- **Acceptance Criteria:**
  - **Scenario: Reproducible Railway config**
    - Given `backend/railway.json` is committed
    - Then it configures build command `npm ci && npm run build`, compiled start command `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js`, health check path `/api/v1/health`, and zero committed secrets
  - **Scenario: Ephemeral filesystem & port disclosure**
    - Given `README.md` documents the live Railway deployment (`https://localbuka-restaurant-discovery-production.up.railway.app`)
    - Then it clearly explains that Railway injects `PORT=8080` (Public Networking targets port `8080`) and ephemeral filesystems reset SQLite on restart/redeploy (so compiled `migrate` + idempotent `seed` run on boot; managed Postgres is the production upgrade path)
  - **Scenario: Secret hygiene**
    - Given `JWT_SECRET`, `DEMO_USER_PASSWORD`, and `CORS_ORIGIN` are needed in production
    - Then they are configured strictly in the Railway dashboard (never committed to Git or `.env`)

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification |
| --- | --- | --- | --- |
| **NFR-1** | Security | Passwords hashed with `bcryptjs` (cost 10); never stored, logged, or returned | `auth.test.ts` + diff inspection |
| **NFR-2** | Security | JWT pinned explicitly to `HS256` on sign and verify; minimal `{ sub, iat, exp }` claims; `JWT_SECRET` >= 32 chars required at startup (fail fast) in dev/prod | `env.ts` + `auth.test.ts` |
| **NFR-3** | Security | 100% parameterized SQLite queries + escaped `LIKE` wildcards (`ESCAPE '\'`); review `userId` derived exclusively from verified JWT `sub` | `restaurants.test.ts` + `reviews.test.ts` |
| **NFR-4** | Security | Never commit `.env` files, secrets, or local `.sqlite` DBs; never log `Authorization` headers or passwords | `.gitignore` + `git ls-files` + logger inspection |
| **NFR-5** | Type Safety | TypeScript `strict: true` compiles with zero errors (`tsc --noEmit`) in both `backend/` and `frontend/` | Typecheck command |
| **NFR-6** | Reliability | Client `apiClient` enforces a **10-second** `AbortController` timeout on all requests; stale discovery requests are aborted; zero swallowed `catch {}` blocks | Code review + unreachable API test |
| **NFR-7** | Performance | Indexed cursor queries avoid `OFFSET` scans and redundant `COUNT(*)` via `limit + 1` fetch; `FlatList` + `React.memo` on `RestaurantCard` *(exact p95 latency target open in OQ-6)* | Query plan / schema indexes + review |
| **NFR-8** | Accessibility | Baseline `accessibilityLabel` and `accessibilityRole` on interactive controls, `KeyboardAvoidingView` on forms, touch targets >= 44pt, text contrast >= `4.5:1` (normal text) / `3:1` (large text) | Component review + manual check |
| **NFR-9** | Compatibility | Verified on **Physical Phone + Expo Go** (`http://<HOST_LAN_IP>:4000/api/v1`), with documented networking matrix for simulators and web fallback (`maxWidth: 480`) | [README.md](../README.md) + manual verification |
| **NFR-10** | Portability | All timestamps stored and returned in UTC ISO-8601 (`strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`); standard SQL schema portable to PostgreSQL | Schema inspection |

---

## 6. Data Model Summary

Full SQLite DDL, constraints, indexes, and ER diagram live in [ARCHITECTURE.md](ARCHITECTURE.md) §4.

- `restaurants` (1) — (*) `restaurant_cuisines` (*) — (1) `cuisines`
- `restaurants` (1) — (*) `restaurant_dietary_options` (*) — (1) `dietary_options`
- `restaurants` (1) — (*) `reviews` (*) — (1) `users`

---

## 7. Constraints & Assumptions

See [PROBLEM.md](PROBLEM.md) §5 for the canonical list of constraints (`6–8h`, `$0`, TypeScript strict, zero stubs) and assumptions (`A-1`..`A-6`).

---

## 8. Open Questions

See [PROBLEM.md](PROBLEM.md) §6 (`OQ-1`..`OQ-8`) — single canonical list so open questions do not drift across documents.

---

## 9. Glossary (Canonical Vocabulary)

Use these exact terms across docs, code, APIs, and tests to avoid naming drift.

| Preferred Term | Meaning | Avoid Mixing With |
| --- | --- | --- |
| **restaurant** | A dining venue listed in LocalBuka | `vendor`, `store`, `place`, `shop` |
| **priceTier** / `price_tier` | Integer `1..4` representing Naira price range (`₦`–`₦₦₦₦`) | `costLevel`, `budget`, `priceRange` |
| **cuisine** | Food category (e.g., `Jollof`, `Suya and Grill`) normalized in `cuisines` | `category`, `tag`, `foodType` |
| **dietaryOption** / `dietary` | Dietary label (e.g., `Halal`, `Vegetarian`) normalized in `dietary_options` | `preference`, `restriction`, `flag` |
| **openNow** / `is_open_now` | Boolean (`0`/`1` in SQLite, `boolean` in API/TS) open status | `active`, `available`, `open` |
| **review** | User-submitted rating (`1..5` int) + comment (`1..1000` chars) | `feedback`, `testimonial`, `post` |
| **reviewCount** / `review_count` | Denormalized total reviews for a restaurant | `totalReviews`, `numReviews` |
| **deliveryTimeMinutes** / `delivery_time_minutes` | Estimated delivery time in positive integer minutes | `eta`, `prepTime`, `duration` |
| **shortDescription** / `short_description` | Concise summary scanned by search alongside `name` and `cuisine` | `summary`, `bio`, `tagline` |
| **cursor** | Opaque Base64URL keyset pagination token bound to sort, order, and filter hash | `page`, `offset`, `token` (reserve `token` for JWT) |
| **token** | Signed `HS256` JWT used in `Authorization: Bearer <token>` | `jwt`, `sessionId`, `apiKey` |
| **user** / **author** | Registered account (`users` table); `author` refers strictly to public `{ id, displayName }` on reviews | `customer`, `client`, `member` |
