# LocalBuka Restaurant Discovery

End-to-end Restaurant Discovery feature built with a layered Node.js/Express + TypeScript + SQLite backend API and a React Native (Expo) + TypeScript mobile frontend.

> **Project Status:** Full-stack MVP + all 5 post-MVP bonus features (`B-00`–`B-05`) are **complete, tested, and verified** (`16` Jest suites / `107/107` automated tests passing across backend and frontend).  
> **Live Backend API (Railway):** `https://localbuka-restaurant-discovery-production.up.railway.app` (`/api/v1/health`)  
> See [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/PLAN.md](docs/PLAN.md).

## Overview & Tech Stack

| Layer | Selection | Rationale |
| --- | --- | --- |
| **Language** | TypeScript (`strict: true`) | Strict DTO contracts and shared mental model across backend and frontend |
| **Backend** | Node.js (current LTS) + Express | Minimal boilerplate, clear middleware pipeline, strong Supertest compatibility |
| **Database** | SQLite via `better-sqlite3` | Zero-cost local setup, fast synchronous queries, isolated test DBs, clean SQL portability to PostgreSQL |
| **Validation** | Zod | Runtime request/environment validation paired with inferred TypeScript types |
| **Auth / Crypto** | `bcryptjs` (cost 10) + `jsonwebtoken` (`HS256`) | Pure JS hashing avoids native build friction; pinned JWT algorithm |
| **Frontend** | React Native (Expo managed workflow) + React Navigation (Native Stack) | Runs on iOS Simulator, Android Emulator, physical device (Expo Go), or web fallback |
| **Token Storage** | `expo-secure-store` (native) / `localStorage` (web fallback only) | OS keystore protection on mobile; documented trade-off on web |
| **Rate Limiting** | `express-rate-limit` (in-memory, tiered) | Protects auth & review writes at `$0` cost; `/health` exempt; `TRUST_PROXY=1` on Railway |
| **Offline Cache** | `@react-native-async-storage/async-storage` | Expo Go compatible page-1 default Discovery cache with clear offline banner |
| **Location** | `expo-location` + pure TS Haversine | `"Nearest"` sort against 55 seeded Nigerian coordinates with graceful permission-denied fallback |
| **Deployment** | Railway (`backend/railway.json`) | Live HTTPS backend with health check on `/api/v1/health` (see ephemeral SQLite caveat below) |
| **Testing** | Jest + Supertest (backend); Jest + React Native Testing Library (frontend) | Standard stack-native testing with fake timers and isolated DB fixtures |

> **Web Fallback Note:** If a mobile emulator or physical device is unavailable, Expo's web target (`npx expo start --web`) is acceptable only when disclosed here and constrained to a mobile-friendly centered container (`maxWidth: 480`).

## Repository Structure

```text
localbuka-restaurant-discovery/
├── .gitignore
├── README.md
├── docs/
│   ├── PROBLEM.md             # Problem statement, users, scope (MoSCoW), constraints, open questions
│   ├── SPEC.md                # Functional & non-functional requirements with acceptance criteria
│   ├── ARCHITECTURE.md        # Stack, schema, seed spec, API contracts, errors, auth, frontend UX
│   ├── PLAN.md                # Vertical-slice milestones, task specs, schedule, traceability matrix
│   ├── PROGRESS.md            # Running status log, decisions, known issues, next steps
│   ├── TESTING.md             # Test strategy, FR-traced test matrices, E2E smoke test script
│   ├── OPERATIONS.md          # Scaling blueprint, security roadmap, risk register, bonus sketches
│   ├── REFLECTION.md          # Written reflection (Q1–Q6 complete)
│   ├── LEARNING.md            # Engineering learning journal template
│   ├── decisions/             # Architecture Decision Records (ADR-001 through ADR-013)
│   └── screenshots/           # Demo screenshots or link to 2–3 min walkthrough recording
├── backend/                   # Express + TypeScript + SQLite API
│   ├── .env.example
│   ├── railway.json           # Railway build/start/healthcheck config (B-05)
│   ├── data/                  # Git-ignored local SQLite database files
│   ├── src/                   # config, db, middleware, routes, controllers, services, repositories, validators, utils, types
│   └── tests/                 # Isolated integration tests + helpers
└── frontend/                  # React Native (Expo) + TypeScript mobile app
    ├── .env.example
    ├── assets/                # 8 locally bundled category images (7 cuisines + fallback)
    ├── src/                   # config, navigation, context, screens, components, hooks, services, types, utils, theme
    └── __tests__/             # Unit and component tests
```

## Documentation Map

| Document | Purpose |
| --- | --- |
| [docs/PROBLEM.md](docs/PROBLEM.md) | Why this feature exists, user stories, Must/Should/Could/Won't scope, constraints, assumptions, open questions |
| [docs/SPEC.md](docs/SPEC.md) | Canonical requirements (`FR-1`..`FR-15`, `NFR-1`..`NFR-10`) with Given/When/Then acceptance criteria and glossary |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagrams, SQLite schema & seed spec, REST API contracts, error envelope, auth lifecycle, frontend state machine |
| [docs/PLAN.md](docs/PLAN.md) | Walking skeleton & vertical-slice tasks (`T-01`..`T-22`), dependencies, 6–8h budget, traceability matrix |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Current milestone status, completed work, known issues, and immediate next steps |
| [docs/TESTING.md](docs/TESTING.md) | Backend and frontend test matrices, manual 10-step smoke test checklist, verification standards |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Scaling from 50 to 1M restaurants, security hardening roadmap, risk register, post-MVP bonuses |
| [docs/decisions/README.md](docs/decisions/README.md) | Index of Architecture Decision Records (`ADR-001`–`ADR-013`) |
| [docs/REFLECTION.md](docs/REFLECTION.md) | Assessment reflection covering approach, scaling, security, trade-offs, debugging story, and tool disclosure |
| [docs/LEARNING.md](docs/LEARNING.md) | Session learning journal template |

## Prerequisites

- **Node.js** (current LTS release) and **npm**
- **Primary Target:** Physical phone with **Expo Go** on the same Wi-Fi network as the host machine (see Local Networking Matrix below)
- Optional alternatives: iOS Simulator (macOS), Android Emulator, or desktop browser (web fallback)

## Setup & Run Instructions

### Backend

```bash
cd backend
cp .env.example .env
# Edit JWT_SECRET (minimum 32 random characters) and DEMO_USER_PASSWORD (local-only, min 8 chars)
# Optional: TRUST_PROXY=false locally; set TRUST_PROXY=1 behind Railway/reverse proxy
# Example secret generator: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm install
npm run migrate
npm run seed
npm run dev
```

*(Note: `npm run seed` is idempotent — running it twice keeps exactly `55` restaurants, `7` cuisines, `6` dietary options, `3` users, and `100` reviews.)*

### Frontend (Primary: Physical Phone + Expo Go)

```bash
cd frontend
cp .env.example .env
# Set EXPO_PUBLIC_API_URL=http://<HOST_LAN_IP>:4000/api/v1
# Phone and computer must share the same Wi-Fi network; allow TCP port 4000 through your firewall
npm install
npx expo start
```

### Automated Tests & Typecheck

```bash
cd backend && npm run typecheck && npm test
cd frontend && npm run typecheck && npm test
```

Latest verified results:
- Backend: `9` suites, `77/77` tests passing (`schema`, `seedData`, `seed`, `health`, `restaurants`, `auth`, `reviews`, `rateLimit`, `geo`)
- Frontend: `7` suites, `30/30` tests passing (`apiClient`, `images`, `useDebounce`, `discoveryCache`, `useUserLocation`, `DiscoveryScreen`, `ReviewForm`)

## Live Backend Deployment (Railway)

- **Live Base URL:** `https://localbuka-restaurant-discovery-production.up.railway.app`
- **API Base Path:** `https://localbuka-restaurant-discovery-production.up.railway.app/api/v1`
- **Config:** [backend/railway.json](backend/railway.json) (`buildCommand`: `npm ci && npm run build`, `startCommand`: `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js`, `healthcheckPath`: `/api/v1/health`)
- **Required Railway Dashboard Variables** (never committed): `NODE_ENV=production`, `TRUST_PROXY=1`, `DATABASE_URL=./data/localbuka.sqlite`, `JWT_SECRET` (`>= 32` random chars), `DEMO_USER_EMAIL=demo@localbuka.test`, `DEMO_USER_PASSWORD` (`>= 8` chars), `CORS_ORIGIN` (comma-separated allowed origins).
- **Port Note:** Railway injects `PORT=8080`, so Railway **Public Networking** is configured to target port `8080` (the server binds to `0.0.0.0` using `env.port`).
- **Ephemeral SQLite Caveat:** Railway's default container filesystem resets on restart/redeploy, so `node dist/db/migrate.js && node dist/db/seed.js` run automatically on boot to guarantee all 55 seeded restaurants, cuisines, dietary options, and coordinates are present immediately. Any newly registered users or submitted reviews persist only until the next container restart/redeploy. The durable production upgrade is managed PostgreSQL (see [docs/OPERATIONS.md](docs/OPERATIONS.md)).

To point the mobile app at the deployed Railway backend instead of a local server:
```dotenv
EXPO_PUBLIC_API_URL=https://localbuka-restaurant-discovery-production.up.railway.app/api/v1
```

## Local Networking Matrix

| Runtime Target | `EXPO_PUBLIC_API_URL` Value | Notes |
| --- | --- | --- |
| **iOS Simulator (macOS)** | `http://localhost:4000/api/v1` | Shares host loopback interface |
| **Android Emulator** | `http://10.0.2.2:4000/api/v1` | `localhost` inside Android refers to the emulator itself |
| **Physical Phone (Expo Go) — Primary Target** | `http://<HOST_LAN_IP>:4000/api/v1` | Phone and laptop must share the same Wi-Fi; allow TCP `4000` through firewall |
| **Web Fallback (Desktop Browser)** | `http://localhost:4000/api/v1` | Backend `CORS_ORIGIN` must include the Expo web origin |

## API Overview & `curl` Examples

Base path: `/api/v1`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Liveness + database connectivity check |
| `GET` | `/filters` | No | Canonical cuisines, dietary options, and Naira price tiers |
| `GET` | `/restaurants` | No | Search, combinable filters, sort (`rating`/`deliveryTime`/`price`/`distance`), and cursor pagination |
| `GET` | `/restaurants/:id` | No | Single restaurant full metadata |
| `GET` | `/restaurants/:id/reviews` | No | Paginated reviews list (newest first) |
| `POST` | `/auth/signup` | No | Register account, return JWT + safe user |
| `POST` | `/auth/login` | No | Verify credentials, return JWT + safe user |
| `GET` | `/auth/me` | Bearer | Restore current authenticated user |
| `POST` | `/restaurants/:id/reviews` | Bearer | Create review tied to token `sub` and atomically update aggregates |

Full request/response schemas and error mappings live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Ready-to-Copy `curl` Examples & Live Verified Sample JSON

Set `API_BASE` to either the live Railway deployment or your local server:
```bash
API_BASE="https://localbuka-restaurant-discovery-production.up.railway.app/api/v1"
# Or local: API_BASE="http://localhost:4000/api/v1"
```

#### 1. Health Check (`GET /health` — Live Railway `200 OK`)
```bash
curl "$API_BASE/health"
```
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-19T20:08:16.526Z"
}
```

#### 2. Canonical Filter Options (`GET /filters` — Live Railway `200 OK`)
```bash
curl "$API_BASE/filters"
```
```json
{
  "cuisines": [
    { "slug": "continental", "name": "Continental" },
    { "slug": "desserts", "name": "Desserts" },
    { "slug": "jollof", "name": "Jollof" },
    { "slug": "nigerian", "name": "Nigerian" },
    { "slug": "pepper-soup", "name": "Pepper Soup" },
    { "slug": "suya-and-grill", "name": "Suya and Grill" },
    { "slug": "swallow", "name": "Swallow" }
  ],
  "dietaryOptions": [
    { "slug": "dairy-free", "name": "Dairy-Free" },
    { "slug": "gluten-free", "name": "Gluten-Free" },
    { "slug": "halal", "name": "Halal" },
    { "slug": "spicy", "name": "Spicy" },
    { "slug": "vegan", "name": "Vegan" },
    { "slug": "vegetarian", "name": "Vegetarian" }
  ],
  "priceTiers": [
    { "tier": 1, "label": "₦500–₦1,500", "shortLabel": "₦" },
    { "tier": 2, "label": "₦1,500–₦4,000", "shortLabel": "₦₦" },
    { "tier": 3, "label": "₦4,000–₦8,000", "shortLabel": "₦₦₦" },
    { "tier": 4, "label": "₦8,000+", "shortLabel": "₦₦₦₦" }
  ]
}
```

#### 3. Discovery List w/ RateLimit Headers (`GET /restaurants?limit=1` — Live Railway `200 OK`)
```bash
curl -i "$API_BASE/restaurants?limit=1"
```
```http
HTTP/1.1 200 OK
ratelimit-limit: 120
ratelimit-policy: 120;w=60
ratelimit-remaining: 119
ratelimit-reset: 60
```
```json
{
  "data": [
    {
      "id": 4,
      "name": "Iya Risi Bodija",
      "shortDescription": "Classic Ibadan canteen serving fluffy pounded yam, ila alasepo, and goat meat.",
      "imageUrl": "asset://swallow",
      "cuisines": ["Nigerian", "Swallow"],
      "priceTier": 1,
      "rating": 5,
      "reviewCount": 2,
      "deliveryTimeMinutes": 22,
      "dietaryOptions": ["Dairy-Free", "Gluten-Free"],
      "isOpenNow": true,
      "neighborhood": "Bodija",
      "city": "Ibadan"
    }
  ],
  "pageInfo": {
    "nextCursor": "eyJ2IjoxLCJzb3J0IjoicmF0aW5nIiwib3JkZXIiOiJkZXNjIiwidmFsdWUiOjUsImlkIjo0LCJmaWx0ZXJIYXNoIjoiMmQ2OWUzOTcifQ",
    "hasMore": true,
    "limit": 1
  }
}
```

#### 4. Distance Sort (`GET /restaurants?sort=distance&lat=6.4474&lng=3.4723&limit=2` — Live Railway `200 OK`)
```bash
curl "$API_BASE/restaurants?sort=distance&lat=6.4474&lng=3.4723&limit=2"
```
```json
{
  "data": [
    {
      "id": 16,
      "name": "Jollof Republic Lekki",
      "shortDescription": "Slow-cooked party rice paired with honey-glazed wings, moi-moi, and sweet dodo.",
      "imageUrl": "asset://jollof",
      "cuisines": ["Jollof", "Nigerian"],
      "priceTier": 2,
      "rating": 4.5,
      "reviewCount": 2,
      "deliveryTimeMinutes": 30,
      "dietaryOptions": ["Dairy-Free", "Halal"],
      "isOpenNow": true,
      "neighborhood": "Lekki Phase 1",
      "city": "Lagos",
      "distanceKm": 0
    },
    {
      "id": 23,
      "name": "Island Creamery Lekki",
      "shortDescription": "Small-batch hibiscus sorbet, coconut gelato, and warm chocolate lava cakes.",
      "imageUrl": "asset://desserts",
      "cuisines": ["Desserts"],
      "priceTier": 2,
      "rating": 5,
      "reviewCount": 2,
      "deliveryTimeMinutes": 26,
      "dietaryOptions": ["Gluten-Free", "Vegetarian"],
      "isOpenNow": true,
      "neighborhood": "Lekki Phase 1",
      "city": "Lagos",
      "distanceKm": 1.3
    }
  ],
  "pageInfo": {
    "nextCursor": "eyJ2IjoxLCJzb3J0IjoiZGlzdGFuY2UiLCJvcmRlciI6ImFzYyIsInZhbHVlIjoxLjMsImlkIjoyMywiZmlsdGVySGFzaCI6ImExMTUzYzA3In0",
    "hasMore": true,
    "limit": 2
  }
}
```

#### 5. Search, Combined Filters & Pagination
```bash
# Search across name, cuisine, and description (e.g., description-only keyword)
curl "$API_BASE/restaurants?q=firewood"

# Combined filters + sort + page size
curl "$API_BASE/restaurants?cuisine=nigerian,jollof&priceTier=2&minRating=4.0&dietary=halal&openNow=true&sort=deliveryTime&order=asc&limit=5"

# Next page using cursor from pageInfo.nextCursor
curl "$API_BASE/restaurants?sort=rating&order=desc&limit=5&cursor=<NEXT_CURSOR>"

# Restaurant detail & paginated reviews (public author projection only)
curl "$API_BASE/restaurants/1"
curl "$API_BASE/restaurants/9/reviews?limit=2"
```

#### 6. Auth & Authenticated Review Creation *(201 samples captured from local compiled `dist/server.js` against a clean temp DB to avoid polluting the live Railway fixture)*
```bash
curl -X POST "$API_BASE/auth/signup" \
  -H "Content-Type: application/json" \
  -d '{"displayName":"Amina Bello","email":"amina.demo@example.com","password":"StrongPassword123!"}'
```
```json
{
  "token": "<JWT_TOKEN>",
  "user": {
    "id": 4,
    "displayName": "Amina Bello",
    "email": "amina.demo@example.com",
    "createdAt": "2026-12-19T20:08:37.569Z"
  }
}
```

```bash
curl -X POST "$API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@localbuka.test","password":"<YOUR_LOCAL_DEMO_PASSWORD>"}'

curl "$API_BASE/auth/me" -H "Authorization: Bearer <TOKEN>"

curl -X POST "$API_BASE/restaurants/14/reviews" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"rating":5,"comment":"Fresh and crunchy chin-chin delivered fast!"}'
```
```json
{
  "review": {
    "id": 101,
    "restaurantId": 14,
    "rating": 5,
    "comment": "Fresh and crunchy chin-chin delivered fast!",
    "author": { "id": 4, "displayName": "Amina Bello" },
    "createdAt": "2026-12-19T20:08:37.755Z"
  },
  "restaurantSummary": {
    "id": 14,
    "rating": 5,
    "reviewCount": 1
  }
}
```

#### 7. Uniform Error Envelopes (`400` / `401` / `404` Live Railway; `429` Local Compiled Server)
```bash
# 400 VALIDATION_ERROR (strict boolean check)
curl "$API_BASE/restaurants?openNow=maybe"
```
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid query parameters",
    "fieldErrors": { "openNow": ["Must be strictly \"true\" or \"false\""] },
    "requestId": "req_bd007e38100a"
  }
}
```

```bash
# 400 INVALID_JSON
curl -X POST "$API_BASE/auth/login" -H "Content-Type: application/json" -d "{broken"
```
```json
{
  "error": {
    "code": "INVALID_JSON",
    "message": "Request body must be valid JSON",
    "requestId": "req_c3ee0fb46ffe"
  }
}
```

```bash
# 401 UNAUTHORIZED
curl -X POST "$API_BASE/restaurants/1/reviews" -H "Content-Type: application/json" -d "{}"
```
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "requestId": "req_cae6387b6307"
  }
}
```

```bash
# 404 RESTAURANT_NOT_FOUND
curl "$API_BASE/restaurants/999999"
```
```json
{
  "error": {
    "code": "RESTAURANT_NOT_FOUND",
    "message": "Restaurant not found",
    "requestId": "req_830ae4e6ac92"
  }
}
```

```http
# 429 RATE_LIMITED (after 10 POST /auth/login attempts within 15 min from local compiled server)
HTTP/1.1 429 Too Many Requests
RateLimit-Policy: 10;w=900
RateLimit-Limit: 10
RateLimit-Remaining: 0
RateLimit-Reset: 900
Retry-After: 900
```
```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Please try again later.",
    "requestId": "req_9c9abcd6d04b"
  }
}
```

## Demo Account (Local Dev Only)

- **Email:** `demo@localbuka.test`
- **Password:** Set via `DEMO_USER_PASSWORD` in `backend/.env` (non-sensitive local-only test fixture; never reuse a real password). Seeded idempotently by `npm run seed`.

## Screenshots & Walkthrough Video

| Discovery | Active Filter Chips | Offline Error Banner & Retry |
| :---: | :---: | :---: |
| <img src="docs/screenshots/01-discovery.jpg" alt="Discovery screen with live Nigerian restaurants" width="240" /> | <img src="docs/screenshots/02-active-filters.jpg" alt="Active filter chips and filtered restaurant results" width="240" /> | <img src="docs/screenshots/03-offline-error.jpg" alt="Inline offline error banner with Retry keeping loaded list visible" width="240" /> |

| Restaurant Detail & Reviews | Auth Modal | Submitted Review & Updated Rating |
| :---: | :---: | :---: |
| <img src="docs/screenshots/04-detail-reviews.jpg" alt="Restaurant detail screen with metadata and reviews" width="240" /> | <img src="docs/screenshots/05-auth-modal.jpg" alt="Sign in and sign up modal" width="240" /> | <img src="docs/screenshots/06-review-submitted.jpg" alt="Review posted with immediate list and rating update" width="240" /> |

**2–3 Minute Walkthrough Video:** [Watch the LocalBuka Restaurant Discovery Demo on YouTube](https://youtu.be/xxXPlsKiDnA)

## Written Reflection

See [docs/REFLECTION.md](docs/REFLECTION.md).
