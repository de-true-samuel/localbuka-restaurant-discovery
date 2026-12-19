# ARCHITECTURE: LocalBuka Restaurant Discovery

> **Phase:** 2 — Architecture & Contracts (How It Is Organized)  
> **Previous:** [SPEC.md](SPEC.md) | **Next:** [PLAN.md](PLAN.md) | **ADRs:** [decisions/README.md](decisions/README.md)

---

## 1. System Overview & Diagrams

### 1.1 High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (React Native / Expo + TS)"]
    UI["Screens & Components"]
    Hooks["Hooks (useDebounce, Discovery, Detail)"]
    AuthCtx["AuthContext + TokenStorage"]
    API["apiClient (fetch, 10s timeout, AbortController)"]
    UI --> Hooks
    UI --> AuthCtx
    Hooks --> API
    AuthCtx --> API
  end

  subgraph Server["Backend (Node.js / Express + TS)"]
    MW["Middleware (requestId, helmet, cors, json, auth, errorHandler)"]
    Routes["Routes (/api/v1/*)"]
    Ctrl["Controllers (Zod validation)"]
    Svc["Services (cursor, auth, transactions)"]
    Repo["Repositories (SQL + row-to-DTO mappers)"]
    MW --> Routes --> Ctrl --> Svc --> Repo
  end

  DB[("SQLite (better-sqlite3, WAL, FK ON)")]

  API -- "HTTP JSON / Bearer JWT" --> MW
  Repo -- "Parameterized SQL" --> DB
```

### 1.2 Locked Stack

| Layer | Selection | Rationale |
| --- | --- | --- |
| **Language** | TypeScript (`strict: true`) across backend & frontend | Shared mental model, strict DTO contracts, safe refactoring |
| **Backend** | Node.js (current LTS) + Express | Minimal boilerplate, clean middleware pipeline, strong Supertest support |
| **Database** | SQLite via `better-sqlite3` (raw parameterized SQL + explicit SQL DDL) | Zero Docker/cloud cost, fast synchronous queries, trivial test isolation, clean PostgreSQL portability |
| **Validation** | Zod | Single source of truth for runtime validation and inferred TS types |
| **Auth / Crypto** | `bcryptjs` (cost 10) + `jsonwebtoken` (`HS256`) | Pure JS hashing avoids native build failures across OSes; pinned algorithm |
| **Frontend** | React Native (Expo managed workflow) + TypeScript + React Navigation (Native Stack) | Runs on iOS Simulator, Android Emulator, Expo Go, or web fallback (`maxWidth: 480`) |
| **Token Storage** | `expo-secure-store` (native), `localStorage` fallback on web only | OS keystore protection on mobile; transparent disclosure on web |
| **Testing** | Jest + Supertest (backend); Jest + React Native Testing Library (frontend) | Stack-native tools with fake timers and reliable async queries |

*Note on package versions:* Install the latest mutually compatible stable releases at setup time and commit `package-lock.json` in both `backend/` and `frontend/`.

---

## 2. Repository Structure & Layer Boundaries

### 2.1 File Layout (Target State)

```text
localbuka-restaurant-discovery/
├── .gitignore
├── README.md
├── docs/
│   ├── PROBLEM.md
│   ├── SPEC.md
│   ├── ARCHITECTURE.md
│   ├── PLAN.md
│   ├── PROGRESS.md
│   ├── TESTING.md
│   ├── OPERATIONS.md
│   ├── REFLECTION.md
│   ├── LEARNING.md
│   ├── decisions/
│   │   ├── README.md
│   │   └── ADR-001..008-*.md
│   └── screenshots/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.ts
│   ├── data/                          # Git-ignored local SQLite DB directory
│   ├── src/
│   │   ├── app.ts                     # Express app builder (no app.listen; exported for Supertest)
│   │   ├── server.ts                  # Entry point: validates env, migrates, binds PORT
│   │   ├── config/env.ts              # Zod-validated environment config (fails fast)
│   │   ├── db/
│   │   │   ├── connection.ts          # better-sqlite3 singleton + WAL & foreign_keys pragmas
│   │   │   ├── migrate.ts             # Idempotent schema creation script
│   │   │   ├── schema.sql             # Canonical SQL DDL
│   │   │   └── seed.ts                # Idempotent seed: 55 restaurants + reviews + 3 reviewers
    │   │   ├── middleware/
    │   │   │   ├── requestId.ts           # Attaches X-Request-Id
    │   │   │   ├── rateLimit.ts           # Tiered express-rate-limit middleware (B-01)
    │   │   │   ├── auth.ts                # requireAuth Bearer JWT verifier
    │   │   │   └── errorHandler.ts        # 404 + global error mapper (uniform JSON envelope)
    │   │   ├── routes/                    # health.routes.ts, filters.routes.ts, restaurants.routes.ts, auth.routes.ts
    │   │   ├── controllers/               # health, restaurants, reviews, auth controllers
    │   │   ├── services/                  # restaurants, reviews, auth services
    │   │   ├── repositories/              # restaurants, reviews, users repos + row->DTO mappers
    │   │   ├── validators/                # restaurants, reviews, auth Zod schemas
    │   │   ├── utils/                     # cursor.ts, geo.ts (B-04), errors.ts, logger.ts
    │   │   └── types/                     # api.ts, express.d.ts
    │   ├── railway.json                   # Railway build/start/healthcheck config (B-05)
│   └── tests/
│       ├── helpers/testDb.ts          # Isolated temp/in-memory DB helper
│       ├── restaurants.test.ts
│       ├── auth.test.ts
│       └── reviews.test.ts
└── frontend/
    ├── .env.example
    ├── app.json
    ├── package.json
    ├── tsconfig.json
    ├── jest.config.js
    ├── App.tsx                        # SafeAreaProvider, AuthProvider, NavigationContainer
    ├── assets/                        # Local fallback food category images / app icon
    ├── src/
    │   ├── config/env.ts              # Reads EXPO_PUBLIC_API_URL with clear dev warning
    │   ├── navigation/RootNavigator.tsx
    │   ├── context/AuthContext.tsx    # Session restore (/auth/me), login, signup, logout, 401 handler
    │   ├── screens/                   # DiscoveryScreen, RestaurantDetailScreen, AuthModalScreen
    │   ├── components/                # SearchHeader, FilterControlsBar, FilterModal, ActiveFilterChips,
    │   │                              # RestaurantList, RestaurantCard, ReviewList, ReviewForm, StateViews
    │   ├── hooks/                     # useDebounce, useRestaurantsDiscovery, useRestaurantDetail, useFilterOptions, useUserLocation (B-04)
    │   ├── services/                  # apiClient, restaurantsApi, authApi, tokenStorage, discoveryCache (B-03)
    │   ├── types/api.ts               # Mirrors backend DTOs exactly
    │   ├── utils/                     # format.ts, queryParams.ts
    │   └── theme/tokens.ts            # Colors, spacing, radii, typography
    └── __tests__/
        ├── useDebounce.test.ts
        ├── DiscoveryScreen.test.tsx
        └── ReviewForm.test.tsx
```

### 2.2 Backend Layer Boundaries

| Layer | Allowed Responsibilities | Forbidden |
| --- | --- | --- |
| **Routes** | URL registration + middleware attachment | Business logic, Zod parsing, SQL |
| **Controllers** | Validate HTTP input via Zod, call **one** service method, return status + JSON DTO | Raw SQL, DB connections, multi-step business logic |
| **Services** | Business orchestration, cursor encode/decode, password hashing, JWT sign/verify, error translation | `req`/`res` Express objects, raw SQL strings |
| **Repositories** | Parameterized SQLite queries, transactions, `snake_case` → `camelCase` DTO mapping | HTTP awareness, leaking raw DB rows to controllers |

### 2.3 Single Source of Naming Truth

- **Database columns:** `snake_case` (`price_tier`, `delivery_time_minutes`, `is_open_now`, `review_count`, `short_description`, `image_url`, `created_at`).
- **API JSON / Query Params / TypeScript DTOs:** `camelCase` (`priceTier`, `deliveryTimeMinutes`, `isOpenNow`, `reviewCount`, `shortDescription`, `imageUrl`, `createdAt`).
- **Mapping boundary:** Performed strictly inside `backend/src/repositories/`.

---

## 3. Configuration, Environment & Networking

### 3.1 Environment Variables

**`backend/.env.example`**
```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=./data/localbuka.sqlite
JWT_SECRET=replace-with-at-least-32-random-characters
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:8081,http://localhost:19006,http://localhost:3000
DEMO_USER_EMAIL=demo@localbuka.test
DEMO_USER_PASSWORD=replace-with-local-demo-password
TRUST_PROXY=false
```

Startup validation (`backend/src/config/env.ts` via Zod — fails fast with clear message):
- `PORT`: integer `1..65535`, default `4000`.
- `DATABASE_URL`: non-empty string (supports `:memory:` for tests).
- `JWT_SECRET`: required string, minimum **32 characters** in `development` and `production`; never fall back to a hardcoded secret in non-test environments.
- `JWT_EXPIRES_IN`: valid duration string (e.g., `24h`, `12h`), default `24h`.
- `CORS_ORIGIN`: comma-separated allowlist parsed into `string[]`. Never use `*` with credentials in production.
- `DEMO_USER_EMAIL`: defaults to `demo@localbuka.test` (local-dev seed fixture only).
- `DEMO_USER_PASSWORD`: required only when running `npm run seed` (minimum 8 chars; never hardcoded in source or committed `.env`).
- `TRUST_PROXY`: default `false`; accepts `"false"`/`"0"`, `"true"`, or positive integer hop count (e.g., `"1"` behind Railway/reverse proxy) for accurate client IP rate limiting (`B-01`).

**`frontend/.env.example`**
```dotenv
EXPO_PUBLIC_API_URL=http://localhost:4000/api/v1
```

### 3.2 Local Networking Matrix

| Runtime Target | `EXPO_PUBLIC_API_URL` Value | Notes |
| --- | --- | --- |
| **iOS Simulator (macOS)** | `http://localhost:4000/api/v1` | Shares host loopback interface |
| **Android Emulator** | `http://10.0.2.2:4000/api/v1` | `localhost` inside Android refers to the emulator itself |
| **Physical Phone (Expo Go) — Primary Target (`OQ-1`)** | `http://<HOST_LAN_IP>:4000/api/v1` | Same Wi-Fi network; allow TCP `4000` through Windows Firewall |
| **Web Fallback (Desktop Browser)** | `http://localhost:4000/api/v1` | Backend `CORS_ORIGIN` must include the Expo web origin |

---

## 4. Data Model, Schema & Seed Specification

### 4.1 Entity-Relationship Diagram

```mermaid
erDiagram
  RESTAURANTS ||--o{ RESTAURANT_CUISINES : has
  CUISINES ||--o{ RESTAURANT_CUISINES : classifies
  RESTAURANTS ||--o{ RESTAURANT_DIETARY_OPTIONS : offers
  DIETARY_OPTIONS ||--o{ RESTAURANT_DIETARY_OPTIONS : describes
  RESTAURANTS ||--o{ REVIEWS : receives
  USERS ||--o{ REVIEWS : authors

  RESTAURANTS {
    int id PK
    text name
    text short_description
    text image_url
    int price_tier "1..4"
    real rating "0.0..5.0"
    int review_count ">= 0"
    int delivery_time_minutes "> 0"
    int is_open_now "0 or 1"
    text neighborhood
    text city
    real latitude "nullable"
    real longitude "nullable"
    text created_at "UTC ISO-8601"
  }
  CUISINES {
    int id PK
    text name UK
    text slug UK
  }
  DIETARY_OPTIONS {
    int id PK
    text name UK
    text slug UK
  }
  USERS {
    int id PK
    text display_name
    text email UK "COLLATE NOCASE"
    text password_hash
    text created_at "UTC ISO-8601"
  }
  REVIEWS {
    int id PK
    int restaurant_id FK
    int user_id FK
    int rating "1..5"
    text comment "1..1000 chars"
    text created_at "UTC ISO-8601"
  }
```

### 4.2 Canonical SQLite DDL (`backend/src/db/schema.sql`)

```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS restaurants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  price_tier INTEGER NOT NULL CHECK (price_tier BETWEEN 1 AND 4),
  rating REAL NOT NULL DEFAULT 0.0 CHECK (rating >= 0.0 AND rating <= 5.0),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  delivery_time_minutes INTEGER NOT NULL CHECK (delivery_time_minutes > 0),
  is_open_now INTEGER NOT NULL DEFAULT 1 CHECK (is_open_now IN (0, 1)),
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cuisines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS restaurant_cuisines (
  restaurant_id INTEGER NOT NULL,
  cuisine_id INTEGER NOT NULL,
  PRIMARY KEY (restaurant_id, cuisine_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (cuisine_id) REFERENCES cuisines(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dietary_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS restaurant_dietary_options (
  restaurant_id INTEGER NOT NULL,
  dietary_option_id INTEGER NOT NULL,
  PRIMARY KEY (restaurant_id, dietary_option_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (dietary_option_id) REFERENCES dietary_options(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurant_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (length(trim(comment)) > 0 AND length(comment) <= 1000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for filtering, sorting, and deterministic cursor tie-breaking
CREATE INDEX IF NOT EXISTS idx_restaurants_rating_id ON restaurants(rating DESC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_delivery_id ON restaurants(delivery_time_minutes ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_price_id ON restaurants(price_tier ASC, id ASC);
CREATE INDEX IF NOT EXISTS idx_restaurants_open_rating ON restaurants(is_open_now, rating DESC, id ASC);
CREATE INDEX IF NOT EXISTS idx_rc_cuisine_restaurant ON restaurant_cuisines(cuisine_id, restaurant_id);
CREATE INDEX IF NOT EXISTS idx_rdo_dietary_restaurant ON restaurant_dietary_options(dietary_option_id, restaurant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant_created ON reviews(restaurant_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
```

### 4.3 Transactional Aggregate Update

Inside `POST /api/v1/restaurants/:id/reviews`, execute inside one SQLite transaction so `rating` and `review_count` are always derived from actual `reviews` rows:

```sql
INSERT INTO reviews (restaurant_id, user_id, rating, comment) VALUES (?, ?, ?, ?);
UPDATE restaurants
SET
  review_count = (SELECT COUNT(*) FROM reviews WHERE restaurant_id = ?),
  rating = ROUND(COALESCE((SELECT AVG(rating) FROM reviews WHERE restaurant_id = ?), 0.0), 1)
WHERE id = ?;
```

Restaurants with `review_count = 0` store `rating = 0.0` and render `"New"` in the UI.

### 4.4 Deterministic Seed Specification (`backend/src/db/seed.ts`)

- **Idempotency:** Run inside a transaction checking existing rows / deterministic keys so executing `npm run seed` twice never duplicates data.
- **Volume:** Exactly **55** invented Nigerian restaurants (5 pages at `limit=12`).
- **Price Tiers (Naira):**
  - `1` — Budget (`₦500–₦1,500`): ~15 restaurants
  - `2` — Mid-range (`₦1,500–₦4,000`): ~18 restaurants
  - `3` — Upscale (`₦4,000–₦8,000`): ~14 restaurants
  - `4` — Premium / Fine Dining (`₦8,000+`): ~8 restaurants
- **Cuisines (all 7 required, each assigned to >= 6 restaurants; most have 1–3):**
  - `Nigerian`, `Suya and Grill`, `Swallow`, `Pepper Soup`, `Jollof`, `Continental`, `Desserts`
- **Dietary Options:** `Halal`, `Vegetarian`, `Vegan`, `Gluten-Free`, `Spicy`, `Dairy-Free`.
- **Locations:** Lekki Phase 1, Victoria Island, Ikoyi, Yaba, Surulere, Ikeja GRA, Gbagada (Lagos); Wuse II, Gwarinpa, Maitama (Abuja); Bodija (Ibadan); GRA Phase 2 (Port Harcourt).
- **Test-Friendly Distributions:**
  - `is_open_now = 1` (~75%) and `is_open_now = 0` (~25%).
  - Deliberate ties across `rating` (6+ at `4.5`), `delivery_time_minutes` (6+ at `30`), and `price_tier`.
  - >= 3 restaurants with `0` reviews (`rating = 0.0`, `review_count = 0`).
  - >= 3 restaurants with unique searchable keywords **only inside `short_description`** (e.g., `"smoky firewood"`, `"palm wine"`, `"charcoal suya"`).
- **Image Assets (`OQ-2`):** 100% locally bundled category images in `frontend/assets/` (`8` files total): `nigerian.png`, `suya-and-grill.png`, `swallow.png`, `pepper-soup.png`, `jollof.png`, `continental.png`, `desserts.png`, and `default.png` (generic fallback). Store deterministic `asset://<slug>` keys in `restaurants.image_url` (e.g., `asset://jollof`) so the DB/API remains CDN-ready later; map keys client-side via `resolveRestaurantImage(imageUrl)` in `frontend/src/utils/images.ts` with `default.png` fallback on unknown key or `onError`.
- **Reviewer Accounts (Local Dev Only, `OQ-8`):** Seed 3 fictional reviewer accounts hashed with `bcryptjs` (cost 10) to author initial reviews. One account uses `DEMO_USER_EMAIL` (`demo@localbuka.test`) and `DEMO_USER_PASSWORD` from `.env` (never reuse a real password). Document it in `README.md` strictly as a *local test fixture*.

---

## 5. REST API Contracts

**Base Path:** `/api/v1` | **Content-Type:** `application/json`

### 5.1 Endpoint Summary

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Liveness + DB ping |
| `GET` | `/filters` | No | Canonical cuisines, dietary options, and price tiers |
| `GET` | `/restaurants` | No | Search, combined filters, sort, cursor pagination |
| `GET` | `/restaurants/:id` | No | Single restaurant full metadata |
| `GET` | `/restaurants/:id/reviews` | No | Paginated reviews list (newest first) |
| `POST` | `/auth/signup` | No | Register account, return JWT + safe user |
| `POST` | `/auth/login` | No | Verify credentials, return JWT + safe user |
| `GET` | `/auth/me` | Bearer | Restore current authenticated user |
| `POST` | `/restaurants/:id/reviews` | Bearer | Create review tied to JWT `sub`, update aggregates |

### 5.2 `GET /api/v1/health`
- **200 OK:** `{ "status": "ok", "database": "connected", "timestamp": "2026-12-19T12:00:00.000Z" }`
- **503 Service Unavailable** if DB query fails.

### 5.3 `GET /api/v1/filters`
- **200 OK:**
```json
{
  "cuisines": [{ "slug": "nigerian", "name": "Nigerian" }, { "slug": "suya-and-grill", "name": "Suya and Grill" }],
  "dietaryOptions": [{ "slug": "halal", "name": "Halal" }, { "slug": "vegetarian", "name": "Vegetarian" }],
  "priceTiers": [
    { "tier": 1, "label": "₦500–₦1,500", "shortLabel": "₦" },
    { "tier": 2, "label": "₦1,500–₦4,000", "shortLabel": "₦₦" },
    { "tier": 3, "label": "₦4,000–₦8,000", "shortLabel": "₦₦₦" },
    { "tier": 4, "label": "₦8,000+", "shortLabel": "₦₦₦₦" }
  ]
}
```

### 5.4 `GET /api/v1/restaurants`

| Query Param | Format / Constraints | Semantics |
| --- | --- | --- |
| `q` | trimmed `string`, max 100 chars | Case-insensitive `LIKE` across `name`, `cuisine` name, and `short_description`; escapes `\`, `%`, `_` with `ESCAPE '\'` |
| `cuisine` | comma-separated or repeated slugs/names | OR within category, AND across categories |
| `priceTier` | comma-separated or repeated integers `1..4` | Reject non-integers or values outside `1..4` with `400` |
| `minRating` | numeric string `0..5` | Reject empty string, `NaN`, `< 0`, `> 5` with `400` |
| `dietary` | comma-separated or repeated slugs/names | OR within category, AND across categories |
| `openNow` | strict `"true"` or `"false"` | Reject any other value with `400` (never `Boolean("false")`) |
| `sort` | `"rating"` \| `"deliveryTime"` \| `"price"` \| `"distance"` *(B-04)* | Default `"rating"`; `"distance"` requires both `lat` and `lng` |
| `order` | `"asc"` \| `"desc"` | Defaults: `rating`→`desc`, `deliveryTime`→`asc`, `price`→`asc`, `distance`→`asc` |
| `lat` | numeric string `-90..90` *(B-04)* | Optional unless `sort=distance`; must be paired with `lng`; canonicalized to `4` decimals in `filterHash` |
| `lng` | numeric string `-180..180` *(B-04)* | Optional unless `sort=distance`; must be paired with `lat`; canonicalized to `4` decimals in `filterHash` |
| `limit` | integer `1..50` | Default `12` |
| `cursor` | opaque Base64URL JSON string | Validated against active `sort`, `order`, and `filterHash`; mismatch returns `400 INVALID_CURSOR` |

**Cursor payload & keyset SQL:**
```json
{ "v": 1, "sort": "rating", "order": "desc", "value": 4.5, "id": 14, "filterHash": "a1b2c3d4" }
```
- Always tie-break by `id ASC` across all 6 sort/order combinations:
  - `rating DESC`: `WHERE (r.rating < :val) OR (r.rating = :val AND r.id > :id) ORDER BY r.rating DESC, r.id ASC LIMIT :limitPlusOne`
  - `rating ASC`: `WHERE (r.rating > :val) OR (r.rating = :val AND r.id > :id) ORDER BY r.rating ASC, r.id ASC LIMIT :limitPlusOne` *(unreviewed `0.0` restaurants appear first)*
  - `deliveryTime ASC`: `WHERE (r.delivery_time_minutes > :val) OR (r.delivery_time_minutes = :val AND r.id > :id) ORDER BY r.delivery_time_minutes ASC, r.id ASC LIMIT :limitPlusOne`
  - `deliveryTime DESC`: `WHERE (r.delivery_time_minutes < :val) OR (r.delivery_time_minutes = :val AND r.id > :id) ORDER BY r.delivery_time_minutes DESC, r.id ASC LIMIT :limitPlusOne`
  - `price ASC`: `WHERE (r.price_tier > :val) OR (r.price_tier = :val AND r.id > :id) ORDER BY r.price_tier ASC, r.id ASC LIMIT :limitPlusOne`
  - `price DESC`: `WHERE (r.price_tier < :val) OR (r.price_tier = :val AND r.id > :id) ORDER BY r.price_tier DESC, r.id ASC LIMIT :limitPlusOne`
- Fetch `limit + 1` rows: if `rows.length > limit`, `hasMore = true`, slice to `limit`, encode `nextCursor` from the last returned item (avoids `COUNT(*)`).

#### 5.4.1 Concrete Input / Output Normalization Examples

| Raw Input | Normalized Output / Error |
| --- | --- |
| `q="  firewood  "` | `"firewood"` → `LIKE '%firewood%' ESCAPE '\'` |
| `q="   "` | `undefined` (no search filter applied) |
| `q="50%_off\\deal"` | Escaped pattern `"%50\\%\\_off\\\\deal%"` with `ESCAPE '\'` |
| `q="a".repeat(101)` | `400 VALIDATION_ERROR` (`fieldErrors.q`) |
| `?cuisine=swallow,jollof` vs `?cuisine=jollof&cuisine=swallow` | Canonicalized `["jollof", "swallow"]` → identical `filterHash` |
| `?priceTier=2,1,2` | Canonicalized `[1, 2]` |
| `?priceTier=5` or `?priceTier=1,abc` | `400 VALIDATION_ERROR` (`fieldErrors.priceTier`) |
| `?openNow=false` | `openNow: false` (closed restaurants only) |
| `?openNow=1` or `?openNow=maybe` or `?openNow=` | `400 VALIDATION_ERROR` (`fieldErrors.openNow`) |
| `?minRating=""` or `?minRating=5.5` | `400 VALIDATION_ERROR` (`fieldErrors.minRating`) |
| `displayName="  Amina Bello  "` | Trimmed `"Amina Bello"` (length 11 → valid) |
| `displayName=" A "` | Trimmed `"A"` (length 1 → `400 VALIDATION_ERROR`) |

**200 OK Response:**
```json
{
  "data": [
    {
      "id": 12,
      "name": "Buka Express Yaba",
      "shortDescription": "Smoky firewood jollof, peppered turkey, and rich egusi served hot.",
      "imageUrl": "asset://jollof",
      "cuisines": ["Nigerian", "Jollof", "Swallow"],
      "priceTier": 2,
      "rating": 4.6,
      "reviewCount": 8,
      "deliveryTimeMinutes": 25,
      "dietaryOptions": ["Halal", "Spicy"],
      "isOpenNow": true,
      "neighborhood": "Yaba",
      "city": "Lagos"
    }
  ],
  "pageInfo": {
    "nextCursor": "<base64url>",
    "hasMore": true,
    "limit": 12
  }
}
```

### 5.5 `GET /api/v1/restaurants/:id`
- Positive integer `:id` (`400 VALIDATION_ERROR` otherwise).
- Returns full restaurant DTO (`summary` + `createdAt`, `latitude`, `longitude`).
- `404 RESTAURANT_NOT_FOUND` if missing.

### 5.6 `GET /api/v1/restaurants/:id/reviews`
- Supports `?limit=20&cursor=...` (`limit` integer `1..50`, default `20`), ordered `created_at DESC, id DESC`.
- **Reviews cursor payload (Base64URL JSON):** `{ "v": 1, "createdAt": "2026-12-18T19:12:00.000Z", "id": 101 }`.
- **Keyset SQL:** `WHERE rv.restaurant_id = :restaurantId AND ((rv.created_at < :createdAt) OR (rv.created_at = :createdAt AND rv.id < :id)) ORDER BY rv.created_at DESC, rv.id DESC LIMIT :limitPlusOne`.
- Malformed or tampered cursor returns `400 INVALID_CURSOR`.
- `404 RESTAURANT_NOT_FOUND` if restaurant doesn't exist.
- Author projection strictly `{ id, displayName }` (never `email` or `passwordHash`).
```json
{
  "data": [
    {
      "id": 101,
      "restaurantId": 12,
      "rating": 5,
      "comment": "Best smoky jollof in Yaba and arrived piping hot.",
      "author": { "id": 3, "displayName": "Chidi Okafor" },
      "createdAt": "2026-12-18T19:12:00.000Z"
    }
  ],
  "pageInfo": { "nextCursor": null, "hasMore": false, "limit": 20 }
}
```

### 5.7 `POST /api/v1/auth/signup`
- Body: `{ displayName: string (2..60), email: string (valid, trimmed, lowercased), password: string (8..72) }`.
- `409 EMAIL_ALREADY_EXISTS` on duplicate email.
- **201 Created:**
```json
{
  "token": "<jwt>",
  "user": { "id": 4, "displayName": "Amina Bello", "email": "amina@example.com", "createdAt": "2026-12-19T12:05:00.000Z" }
}
```

### 5.8 `POST /api/v1/auth/login`
- Body: `{ email: string, password: string (1..72) }`.
- Always returns generic `401 INVALID_CREDENTIALS` (`"Invalid email or password"`) on unknown email OR wrong password.
- **200 OK:** Same `{ token, user }` envelope as signup.

### 5.9 `GET /api/v1/auth/me`
- Requires `Authorization: Bearer <token>`.
- **200 OK:** `{ "user": { "id": 4, "displayName": "Amina Bello", "email": "amina@example.com", "createdAt": "..." } }`.
- **401:** `UNAUTHORIZED` or `TOKEN_EXPIRED`.

### 5.10 `POST /api/v1/restaurants/:id/reviews`
- Requires `Authorization: Bearer <token>`.
- `userId` derived strictly from verified JWT `sub`; client-supplied `userId`, `author`, `createdAt` ignored/stripped.
- Body: `{ rating: integer 1..5, comment: string (trimmed 1..1000) }`.
- **201 Created:**
```json
{
  "review": {
    "id": 102,
    "restaurantId": 12,
    "rating": 5,
    "comment": "Generous portions and fast delivery.",
    "author": { "id": 4, "displayName": "Amina Bello" },
    "createdAt": "2026-12-19T12:10:00.000Z"
  },
  "restaurantSummary": {
    "id": 12,
    "rating": 4.7,
    "reviewCount": 9
  }
}
```

---

## 6. Standardized Error Handling & Middleware Pipeline

### 6.1 Uniform Error Envelope
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "fieldErrors": { "minRating": ["Must be between 0 and 5"] },
    "requestId": "req_9f3c1a"
  }
}
```

### 6.2 Error Mapping Table

| Scenario | HTTP | `error.code` | Message |
| --- | --- | --- | --- |
| Invalid query/body/param | `400` | `VALIDATION_ERROR` | Summary + `fieldErrors` map |
| Malformed JSON body | `400` | `INVALID_JSON` | `"Request body must be valid JSON"` |
| Corrupt/mismatched cursor | `400` | `INVALID_CURSOR` | `"Invalid or expired pagination cursor"` |
| Missing/malformed Bearer token | `401` | `UNAUTHORIZED` | `"Authentication required"` |
| Expired JWT | `401` | `TOKEN_EXPIRED` | `"Your session has expired. Please log in again."` |
| Wrong email or password | `401` | `INVALID_CREDENTIALS` | `"Invalid email or password"` |
| Unknown route | `404` | `NOT_FOUND` | `"Resource not found"` |
| Unknown restaurant ID | `404` | `RESTAURANT_NOT_FOUND` | `"Restaurant not found"` |
| Duplicate signup email | `409` | `EMAIL_ALREADY_EXISTS` | `"An account with this email already exists"` |
| Rate limit exceeded (`B-01`) | `429` | `RATE_LIMITED` | `"Too many requests. Please try again later."` *(plus `Retry-After` & `RateLimit-*` headers)* |
| Unhandled exception | `500` | `INTERNAL_ERROR` | `"An unexpected error occurred"` *(stack logged server-side only)* |

### 6.3 Express Middleware Order
1. `app.set('trust proxy', ...)` when `TRUST_PROXY` is enabled (`B-01`)
2. `requestId` + structured request log (method, path, status, durationMs, requestId — never log `Authorization` header or passwords)
3. `helmet`
4. `cors` (allowlist from `env.CORS_ORIGIN`)
5. `express.json({ limit: '100kb' })`
6. Tiered `express-rate-limit` middleware (`B-01`; `/api/v1/health` exempt):
   - `/api/v1/auth/signup`, `/api/v1/auth/login`: strict (`10 / 15 min` default)
   - `POST /api/v1/restaurants/:id/reviews`: moderate (`20 / 15 min` default)
   - `GET /api/v1/restaurants*`, `GET /api/v1/filters`: generous (`120 / 1 min` default)
7. Route handlers (`/api/v1/...`)
8. 404 catch-all handler
9. Global error handler (ZodError, SyntaxError, SQLite errors, `AppError`, unknown errors)

### 6.4 Classic Input Traps Prevented
- `Number("") === 0` → validate raw string before numeric parsing.
- `Boolean("false") === true` → accept only literal `"true"` / `"false"`.
- SQL `LIKE` wildcard injection (`%`, `_`) → escape `\`, `%`, `_` with `ESCAPE '\'`.
- Bcrypt 72-byte truncation DoS → cap password length at `72` chars in Zod.

---

## 7. Authentication & Token Lifecycle

- **Password Hashing:** `bcryptjs.hash(password, 10)` on signup; `bcryptjs.compare` on login.
- **JWT Contract:** Explicitly pinned `HS256` on both `jwt.sign` and `jwt.verify`; minimal claims `{ sub: String(user.id), iat, exp }`.
- **Client Token Storage:** `expo-secure-store` on iOS/Android; `localStorage` fallback strictly when `Platform.OS === 'web'`.
- **Session Restoration:** On mount, `AuthContext` reads stored token → calls `GET /api/v1/auth/me`. On `401`, silently clears token and boots as guest.
- Production hardening upgrades (`argon2id`, refresh tokens, rate limiting, `httpOnly` cookies) are tracked in [OPERATIONS.md](OPERATIONS.md) §2.

---

## 8. Frontend Architecture & UX State Machine

### 8.1 Navigation Stack (`RootNavigator`)
- `Discovery` (`DiscoveryScreen`) — root route
- `RestaurantDetail` (`RestaurantDetailScreen`, params: `{ restaurantId: number }`)
- `AuthModal` (`AuthModalScreen`, `presentation: 'modal'`, params: `{ reason?: 'session_expired' | 'review_required' }`)

### 8.2 Component Responsibility Table

| Component | Responsibility | Key Props / State |
| --- | --- | --- |
| `SearchHeader` | Controlled search input + clear (`×`) + auth status pill | `value`, `onChangeText`, `onClear` |
| `FilterControlsBar` | Filter Modal button (active count badge) + Sort selector (`Top Rated`, `Fastest`, `Lowest Price`) | `activeFilterCount`, `sort`, `onOpenFilters`, `onChangeSort` |
| `FilterModal` | Draft-vs-Apply: multi-select cuisines, price tier, min rating (`Any`, `3.5+`, `4.0+`, `4.5+`), dietary options, open-now toggle, Reset & Apply | `visible`, `initialFilters`, `options`, `onApply`, `onClose` |
| `ActiveFilterChips` | Horizontally scrollable removable chips + `Clear all` chip | `filters`, `onRemoveChip`, `onClearAll` |
| `RestaurantList` | Virtualized `FlatList`: `keyExtractor`, `onEndReached` (`0.4`), `RefreshControl`, `ListEmptyComponent`, `ListFooterComponent` | `items`, `isLoadingMore`, `loadMoreError`, `isRefreshing`, `onRefresh`, `onLoadMore`, `onPressCard` |
| `RestaurantCard` | `React.memo` card: image w/ `onError` fallback, name, cuisines, `₦` tier, rating (`"New"` if `reviewCount === 0`), delivery time, open/closed badge | `restaurant`, `onPress` |
| `StateViews` | Reusable `LoadingView`, `EmptyView` (Clear Filters CTA), `ErrorView` (Retry CTA) | `title`, `message`, `onAction`, `actionLabel` |
| `ReviewList` | Renders reviews (author `displayName`, stars, relative date, comment) with independent loading/empty/error states | `reviews`, `isLoading`, `error`, `onRetry` |
| `ReviewForm` | 1–5 star picker, multiline comment (`0/1000`), inline validation, double-submit guard, draft preservation when unauthenticated or on `401` | `onSubmit`, `isSubmitting`, `draftRating`, `draftComment`, `isAuthenticated`, `onRequestAuth` |

### 8.3 Hooks & Client Modules
- **`useDebounce<T>(value: T, delayMs = 300): T`** — returns debounced value; clears timeout on change/unmount.
- **`useRestaurantsDiscovery()`** — manages search, debounced search, applied filters, sort, items, cursor, `hasMore`, loading/refresh/error states; cancels stale requests via `AbortController`; locks duplicate pagination with `isFetchingNextRef`; deduplicates appended items by `id`.
- **`useRestaurantDetail(restaurantId)`** — fetches metadata + reviews; `submitReview(payload)` prepends created review and updates local `rating`/`reviewCount` from `restaurantSummary`.
- **`useFilterOptions()`** — loads `GET /api/v1/filters`.
- **`apiClient.ts`** — `fetch` wrapper with 10s `AbortController` timeout, auto-attaches Bearer token, parses uniform error envelope, throws typed `AppApiError(status, code, message, fieldErrors, isNetworkError)`.
- **Cross-screen rating sync:** Lightweight callback or shared summary update map so navigating back to Discovery updates the card's `rating` and `reviewCount` without resetting scroll position.

### 8.4 ASCII Wireframes

**Discovery Screen**
```text
+------------------------------------------+
| LocalBuka                    [Log In]    |
| [ Search restaurants, cuisines... (x) ]  |
| [ Filters (2) ]   Sort: [Top Rated v]    |
| [Jollof x] [₦₦ x] [Clear all]            |
+------------------------------------------+
| +--------------------------------------+ |
| | [Image]  Buka Express Yaba    [Open] | |
| | Nigerian • Jollof • Swallow          | |
| | ★ 4.6 (8)  •  ₦₦  •  25 min          | |
| +--------------------------------------+ |
| | [Image]  Suya Palace VI     [Closed] | |
| | Suya and Grill • Pepper Soup         | |
| | ★ 4.5 (12) •  ₦₦₦ •  35 min          | |
| +--------------------------------------+ |
|          ( Loading more... )             |
+------------------------------------------+
```

**Empty State**
```text
+------------------------------------------+
|      No restaurants match your filters   |
|  Try removing a filter or changing your  |
|                search term.              |
|            [ Clear All Filters ]         |
+------------------------------------------+
```

**Restaurant Detail + Review Form**
```text
+------------------------------------------+
| < Back                                   |
| [         Hero Image w/ Fallback       ] |
| Buka Express Yaba                [Open]  |
| ★ 4.6 (8 reviews) • ₦₦ (₦1,500–₦4,000)   |
| Yaba, Lagos • 25 min delivery            |
| [Nigerian] [Jollof] [Halal] [Spicy]      |
|------------------------------------------|
| Write a Review                           |
| ★ ★ ★ ★ ☆   (Tap to rate)                |
| [ Share your experience...            ]  |
|                           42 / 1000      |
|              [ Submit Review ]           |
|------------------------------------------|
| Reviews (8)                              |
| Chidi Okafor • ★★★★★ • 1d ago            |
| Best smoky jollof in Yaba.               |
+------------------------------------------+
```

### 8.5 UX State Machine & Sequence Flows

| State / Event | Required UI Behavior |
| --- | --- |
| Initial mount fetch | Centered `LoadingView` |
| Typing in search (`< 300ms`) | Keep current list visible; debounce triggers fetch after 300ms idle |
| Fast re-typing / filter change | Cancel previous request via `AbortController`; reset `cursor` to `null` |
| Pull to refresh | `RefreshControl` spinner; keep current list until fresh page 1 arrives |
| Scrolling near bottom (`hasMore`) | Bottom footer spinner; lock duplicate fetches until response settles |
| Pagination page 2+ fails | Keep page 1 items visible; show inline footer error + `Retry` |
| Zero results | `EmptyView` with working `Clear All Filters` button |
| Initial API unreachable / timeout | `ErrorView` + `Retry` button |
| Image load failure | `onError` switches to bundled local fallback asset |
| Review submitted while logged out | Open `AuthModal`; preserve draft rating & comment |
| Review returns `401 TOKEN_EXPIRED` | `handleUnauthorized()`, open `AuthModal` with expired banner, preserve draft |
| Review returns `400 VALIDATION_ERROR` | Inline field errors; keep form populated |
| Review returns `201 Created` | Prepend review, update rating/count, clear form, show confirmation |

**Expired-Token Recovery Sequence**
```mermaid
sequenceDiagram
  actor U as User
  participant RF as ReviewForm
  participant API as Backend API
  participant AC as AuthContext
  participant AM as AuthModal

  U->>RF: Submit Review (rating=5, comment="Great!")
  RF->>RF: Client validation passes
  RF->>API: POST /restaurants/:id/reviews (expired Bearer JWT)
  API-->>RF: 401 { error: { code: "TOKEN_EXPIRED" } }
  RF->>AC: handleUnauthorized()
  AC->>AC: Clear stored token, retain draft { rating: 5, comment: "Great!" }
  AC->>AM: Open modal ("Your session has expired. Please log in again.")
  U->>AM: Logs in successfully
  AM-->>RF: Modal closes — draft still populated & ready to submit
```

---

## 9. Deployment Boundary

- **MVP (`T-01`–`T-22`):** Runs strictly locally at `$0` cost (no Docker, no paid cloud services).
- **Post-MVP Bonus (`B-05`, `ADR-013`):** Deployed live on **Railway** at `https://localbuka-restaurant-discovery-production.up.railway.app` using `backend/railway.json`:
  - Build: `npm ci && npm run build`
  - Boot: `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js` (compiled JS)
  - Health check: `/api/v1/health`
  - Port note: Railway injects `PORT=8080` (Public Networking targets port `8080`)
  - Proxy setting: `TRUST_PROXY=1` (so rate limiting uses client IP)
  - Secrets injected strictly in the Railway dashboard (`JWT_SECRET`, `DEMO_USER_PASSWORD`, `CORS_ORIGIN`, `NODE_ENV=production`)
  - **Caveat:** Ephemeral container filesystems wipe local SQLite files on restart/redeploy, so compiled `migrate` + idempotent `seed` run automatically on boot. Durable production storage requires managed PostgreSQL.

### 9.1 Bonus Module Contracts (`B-03`, `B-04`)
- **`frontend/src/services/discoveryCache.ts` (`B-03`):** Wraps `@react-native-async-storage/async-storage` under versioned key `localbuka:discovery_cache:v1` storing `{ items: RestaurantSummary[], savedAt: string }`. Writes only on successful default unfiltered page-1 fetches; reads only when initial load fails with `isNetworkError === true`; corrupt entries are safely discarded.
- **`backend/src/utils/geo.ts` (`B-04`):** Pure TypeScript Haversine formula (`haversineDistanceKm(lat1, lng1, lat2, lng2)`) returning distance in km rounded to 1 decimal place. Distance sorting places `null` coordinates last and tie-breaks deterministically by `id ASC`. Restaurant summary DTO exposes optional `distanceKm?: number | null` when request includes valid `lat`/`lng`.
- **`frontend/src/hooks/useUserLocation.ts` (`B-04`):** Uses `expo-location` (`requestForegroundPermissionsAsync` + `getCurrentPositionAsync`), returning coordinates, loading state, and non-blocking error/permission-denied status.

Production scaling, security hardening, and post-MVP roadmap live in [OPERATIONS.md](OPERATIONS.md).
