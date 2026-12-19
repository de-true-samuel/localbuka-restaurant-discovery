# LocalBuka Restaurant Discovery

End-to-end Restaurant Discovery feature built with a layered Node.js/Express + TypeScript + SQLite backend API and a React Native (Expo) + TypeScript mobile frontend.

> **Project Status:** Full-stack MVP is **complete, tested, and verified on a physical phone with Expo Go** (`12` Jest suites / `77/77` automated tests passing across backend and frontend). See [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/PLAN.md](docs/PLAN.md).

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
│   ├── decisions/             # Architecture Decision Records (ADR-001 through ADR-008)
│   └── screenshots/           # Demo screenshots or link to 2–3 min walkthrough recording
├── backend/                   # Express + TypeScript + SQLite API
│   ├── .env.example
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
| [docs/decisions/README.md](docs/decisions/README.md) | Index of Architecture Decision Records (`ADR-001`–`ADR-008`) |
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
- Backend: `7` suites, `62/62` tests passing (`schema`, `seedData`, `seed`, `health`, `restaurants`, `auth`, `reviews`)
- Frontend: `5` suites, `15/15` tests passing (`apiClient`, `images`, `useDebounce`, `DiscoveryScreen`, `ReviewForm`)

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
| `GET` | `/restaurants` | No | Search, combinable filters, sort, and cursor pagination |
| `GET` | `/restaurants/:id` | No | Single restaurant full metadata |
| `GET` | `/restaurants/:id/reviews` | No | Paginated reviews list (newest first) |
| `POST` | `/auth/signup` | No | Register account, return JWT + safe user |
| `POST` | `/auth/login` | No | Verify credentials, return JWT + safe user |
| `GET` | `/auth/me` | Bearer | Restore current authenticated user |
| `POST` | `/restaurants/:id/reviews` | Bearer | Create review tied to token `sub` and atomically update aggregates |

Full request/response schemas and error mappings live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Ready-to-Copy `curl` Examples

```bash
# 1. Health check
curl http://localhost:4000/api/v1/health

# 2. Canonical filter options (cuisines, dietary options, Naira price tiers)
curl http://localhost:4000/api/v1/filters

# 3. Search across name, cuisine, and description (e.g., description-only keyword)
curl "http://localhost:4000/api/v1/restaurants?q=firewood"

# 4. Combined filters + sort + page size
curl "http://localhost:4000/api/v1/restaurants?cuisine=nigerian,jollof&priceTier=2&minRating=4.0&dietary=halal&openNow=true&sort=deliveryTime&order=asc&limit=5"

# 5. Next page using cursor from pageInfo.nextCursor
curl "http://localhost:4000/api/v1/restaurants?sort=rating&order=desc&limit=5&cursor=<NEXT_CURSOR>"

# 6. Restaurant detail & paginated reviews (public author projection only)
curl http://localhost:4000/api/v1/restaurants/1
curl "http://localhost:4000/api/v1/restaurants/9/reviews?limit=2"

# 7. Sign up / Log in / Restore current user
curl -X POST http://localhost:4000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"displayName":"Amina Bello","email":"amina@example.com","password":"StrongPassword123!"}'

curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@localbuka.test","password":"<YOUR_LOCAL_DEMO_PASSWORD>"}'

curl http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer <TOKEN>"

# 8. Submit authenticated review (updates restaurant rating & reviewCount atomically)
curl -X POST http://localhost:4000/api/v1/restaurants/14/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"rating":5,"comment":"Fresh and crunchy chin-chin delivered fast!"}'

# 9. Sample uniform error responses (400 / 401 / 404)
curl "http://localhost:4000/api/v1/restaurants?openNow=maybe"
curl -X POST http://localhost:4000/api/v1/restaurants/1/reviews \
  -H "Content-Type: application/json" \
  -d '{"rating":5,"comment":"No token"}'
curl http://localhost:4000/api/v1/restaurants/999999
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
