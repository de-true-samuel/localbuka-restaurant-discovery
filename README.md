# LocalBuka Restaurant Discovery

End-to-end Restaurant Discovery feature built with a layered Node.js/Express + TypeScript + SQLite backend API and a React Native (Expo) + TypeScript mobile frontend.

> **Project Status:** Architecture, specification, decision records, and vertical-slice implementation plan are complete (key setup choices locked for Physical Phone + Expo Go and local category assets). Application implementation has not started yet — see [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/PLAN.md](docs/PLAN.md).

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
│   ├── REFLECTION.md          # Written reflection (Q1–Q4 drafted; Q5–Q6 human-authored templates)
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
| [docs/REFLECTION.md](docs/REFLECTION.md) | Assessment reflection covering approach, scaling, security, trade-offs, and human-authored templates |
| [docs/LEARNING.md](docs/LEARNING.md) | Session learning journal template |

## Prerequisites

- **Node.js** (current LTS release) and **npm**
- **Primary Target:** Physical phone with **Expo Go** on the same Wi-Fi network as the host machine (see Local Networking Matrix below)
- Optional alternatives: iOS Simulator (macOS), Android Emulator, or desktop browser (web fallback)

## Planned Setup & Run Commands

Once the application packages are scaffolded (`T-01`–`T-03`):

### Backend

```bash
cd backend
cp .env.example .env
# Edit JWT_SECRET to at least 32 random characters
npm install
npm run migrate
npm run seed
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Update EXPO_PUBLIC_API_URL per the Local Networking Matrix below
npm install
npx expo start
```

### Automated Tests

```bash
cd backend && npm test
cd frontend && npm test
```

## Local Networking Matrix

| Runtime Target | `EXPO_PUBLIC_API_URL` Value | Notes |
| --- | --- | --- |
| **iOS Simulator (macOS)** | `http://localhost:4000/api/v1` | Shares host loopback interface |
| **Android Emulator** | `http://10.0.2.2:4000/api/v1` | `localhost` inside Android refers to the emulator itself |
| **Physical Phone (Expo Go) — Primary Target** | `http://<HOST_LAN_IP>:4000/api/v1` | Phone and laptop must share the same Wi-Fi; allow TCP `4000` through firewall |
| **Web Fallback (Desktop Browser)** | `http://localhost:4000/api/v1` | Backend `CORS_ORIGIN` must include the Expo web origin |

## Planned API Overview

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

Full request/response schemas and error mappings live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Ready-to-copy `curl` examples and screenshots/recording links will be added here during final documentation (`T-21`).

## Demo Account (Local Dev Only)

- **Email:** `demo@localbuka.test`
- **Password:** Set via `DEMO_USER_PASSWORD` in `backend/.env` (non-sensitive local-only test fixture; never reuse a real password). Seeded when `npm run seed` runs (`T-05b`).

## Screenshots & Walkthrough Video

*Placeholder — 4–6 screenshots (Discovery, Active Filter Chips, Empty/Error Retry state, Detail + Reviews, Submit Review/Auth) will be placed in `docs/screenshots/` and embedded directly here once MVP flows are verified, followed by a link to a 2–3 minute Loom/unlisted screen recording.*

## Written Reflection

See [docs/REFLECTION.md](docs/REFLECTION.md).
