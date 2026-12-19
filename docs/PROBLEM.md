# PROBLEM: LocalBuka Restaurant Discovery

> **Phase:** 0 — Discovery (What & Why)  
> **Status:** Defined — Open Questions listed in §6 require confirmation before or during implementation.  
> **Next Document:** [SPEC.md](SPEC.md)

---

## 1. Problem Statement

Hungry diners in Nigerian cities and technical reviewers evaluating the LocalBuka platform need a fast, reliable mobile restaurant discovery experience backed by a real API and database because static lists cannot demonstrate realistic filtering, sorting, pagination, authentication, or persisted user reviews. Today, without an integrated discovery vertical slice, users cannot search across restaurant names, cuisines, and descriptions, combine multi-facet filters (cuisine, Naira price tier, rating, dietary options, open status), paginate deterministically through 50+ listings, or submit authenticated reviews that immediately update aggregate ratings. Success looks like: a user can launch the app, search and combine filters with sub-second perceived responsiveness, browse all 55 seeded Nigerian restaurants with zero duplicate/skipped rows across pages, recover gracefully from offline errors or expired sessions, sign up/log in, submit a review whose rating immediately syncs across screens and persists after reload — all delivered cleanly within a focused **6–8 hour** scope and **$0 cost** constraint.

---

## 2. Users & User Stories

### 2.1 User Roles

| Role | Description | Key Capabilities |
| --- | --- | --- |
| **Guest Diner** | Unauthenticated visitor browsing restaurants | Search, filter, sort, paginate, view restaurant details and reviews, view auth prompt when attempting to review |
| **Authenticated Diner** | Signed-in user with a valid Bearer JWT | All Guest Diner capabilities plus submitting reviews tied to their account identity and restoring sessions via `/auth/me` |
| **Technical Reviewer** | Engineer assessing architecture, UX, security, testing, and documentation | Cold-clones repo, runs backend/frontend/tests from `README.md`, inspects API contracts via `curl`/Postman, reads `REFLECTION.md` |

### 2.2 User Stories

- **US-1:** As a diner, I want to search restaurants by name, cuisine, or description keywords so that I can quickly find dishes like `"firewood"` jollof or `"suya"` without knowing the exact restaurant name.
- **US-2:** As a diner, I want to combine cuisine, Naira price tier, minimum rating, dietary option, and open-now filters with sorting so that I can narrow down choices that fit my budget and cravings.
- **US-3:** As a diner, I want to see active filters as removable chips and clear all of them in one tap so that I always know what is constraining my results.
- **US-4:** As a diner, I want smooth infinite scroll and pull-to-refresh so that I can browse large result sets without duplicate cards or losing my place if a page fails.
- **US-5:** As a diner, I want to inspect a restaurant's full details and existing reviews so that I can decide whether to order from it.
- **US-6:** As an authenticated diner, I want to submit a 1–5 star rating and comment so that other diners benefit from my experience and the restaurant's rating updates immediately.
- **US-7:** As a diner whose session expires while writing a review, I want to be prompted to log back in without losing my typed review draft so that I do not have to rewrite my comment.
- **US-8:** As a technical reviewer, I want reproducible local setup, automated tests covering high-signal edge cases, clear error envelopes, and honest trade-off documentation so that I can evaluate engineering quality efficiently.

---

## 3. Scope Matrix (MoSCoW)

Defining what we will **not** build is just as important as defining what we will build.

| Bucket | Item | Notes |
| --- | --- | --- |
| **Must (MVP)** | 55 invented, realistic Nigerian restaurants seeded idempotently with cuisines, dietary options, reviews, and 3 local-dev reviewer accounts | Exceeds 50+ minimum; yields 5 pages at `limit=12` |
| **Must (MVP)** | `GET /api/v1/health`, `GET /api/v1/restaurants` (search across name/cuisine/description, combinable filters, sort, cursor pagination), `GET /api/v1/restaurants/:id`, `GET /api/v1/restaurants/:id/reviews` | Full REST contracts in [ARCHITECTURE.md](ARCHITECTURE.md) |
| **Must (MVP)** | `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me` with hashed passwords and Bearer JWT | Zero plaintext passwords; generic `401` on login failure |
| **Must (MVP)** | `POST /api/v1/restaurants/:id/reviews` (auth required, `userId` strictly from JWT `sub`, atomic rating/count transaction) | Returns created review + updated `restaurantSummary` |
| **Must (MVP)** | Discovery Screen: live API, ~300ms debounced search, Filter Modal (draft/apply), removable active chips + Clear All, sort, `FlatList` infinite scroll + pull-to-refresh, loading/empty/error + retry | Zero hardcoded mock arrays |
| **Must (MVP)** | Restaurant Detail Screen: full metadata, reviews list, auth-gated review form with frontend & backend validation, instant review display, cross-screen rating sync, expired-token draft preservation | Clean error recovery |
| **Must (MVP)** | Automated backend tests (search/filter/sort/cursor/auth/reviews) & frontend tests (`useDebounce`, Discovery states, `ReviewForm` validation & `401` draft preservation) | Isolated in-memory/temp SQLite DB |
| **Must (MVP)** | Public GitHub repo, `README.md` with setup & `curl` examples, screenshots/2–3 min video, `docs/REFLECTION.md` | Verified via cold clone |
| **Should (Polish)** | `GET /api/v1/filters` endpoint so filter options remain synchronized with DB seed values | Lightweight; included in MVP build plan |
| **Should (Polish)** | Baseline accessibility (`accessibilityLabel`, `accessibilityRole`), `KeyboardAvoidingView`, >= 44pt tap targets | Included as baseline standard |
| **Could (Bonus Only)** | Free-tier cloud deployment, offline cached page-1 results, GPS distance sort, API rate limiting, full accessibility pass | **Unlocked post-MVP (2026-12-19)** — MVP `T-01`–`T-22` is complete; tracked as `B-00`–`B-05` (`FR-B1`–`FR-B5`) in [SPEC.md](SPEC.md) & [PLAN.md](PLAN.md) |
| **Won't (Out of Scope)** | Cart/checkout, order tracking, admin dashboard, email verification, password reset, photo uploads, OAuth | Explicitly forbidden for this build |

---

## 4. Rubric-to-Architecture Alignment

| Assessment Criterion | Weight | Primary Enforcing Documents |
| --- | --- | --- |
| **Architecture & Code Quality** | 25% | [ARCHITECTURE.md](ARCHITECTURE.md) (layered backend, modular frontend, normalized schema), [decisions/](decisions/README.md) |
| **End-to-End Integration** | 25% | [ARCHITECTURE.md](ARCHITECTURE.md) (REST contracts, uniform error envelope), [SPEC.md](SPEC.md) |
| **UX & State Handling** | 20% | [SPEC.md](SPEC.md) (`FR-8`–`FR-15`), [ARCHITECTURE.md](ARCHITECTURE.md) (wireframes, state machine, draft preservation) |
| **Testing & Reliability** | 15% | [TESTING.md](TESTING.md) (FR-traced test matrices, isolated DB, atomic tx, security checks) |
| **Communication & Reflection** | 15% | [README.md](../README.md), [REFLECTION.md](REFLECTION.md), screenshots/video |

---

## 5. Constraints & Assumptions

### Constraints (Non-Negotiable)

- **Time budget:** 6–8 hours of focused engineering work.
- **Cost budget:** $0 (no paid APIs, cloud DBs, Docker host requirements, or paid image services).
- **Stack:** TypeScript (`strict: true`), Node.js (current LTS) + Express, SQLite (`better-sqlite3`), Zod, `bcryptjs` + `jsonwebtoken`, React Native (Expo managed workflow) + React Navigation (Native Stack), Jest + Supertest + React Native Testing Library.
- **Data realism:** 50+ invented Nigerian restaurants (target 55) with authentic dishes, neighborhoods, cities, and Naira (`₦`) price tiers.
- **Naming consistency:** `snake_case` in SQLite; `camelCase` in API JSON, query params, and TypeScript DTOs.
- **Submission window:** Reply within the 2-day submission window with a public/shared GitHub repository.
- **Zero stubs:** Every screen, list, detail view, auth check, and review submission must hit the live backend API.

### Assumptions (To Verify Early)

- **A-1:** A modern Node.js LTS runtime and `npm` are installed locally (verify during `T-01`).
- **A-2:** At least one mobile runtime target is available (iOS Simulator, Android Emulator, physical phone with Expo Go, or desktop browser via Expo Web fallback).
- **A-3:** English-only UI and copy for MVP.
- **A-4:** Static `is_open_now` boolean values in seed data are acceptable for predictable testing and demos across time zones (documented trade-off in [ADR-007](decisions/ADR-007-static-open-now-and-image-fallback.md)).
- **A-5:** Multiple reviews per user per restaurant are permitted in MVP to simplify repeated demo submissions (documented trade-off in [ADR-004](decisions/ADR-004-transactional-rating-aggregates-and-multi-review.md)).
- **A-6:** 100% locally bundled category image assets in `frontend/assets/` (7 core cuisines + 1 generic fallback) eliminate third-party image uptime risk and ensure crisp rendering offline and during recordings.

---

## 6. Open Questions

Do not silently guess answers to open questions below — resolve them before implementing the affected task.

| ID | Question | Owner | Affects | Status | Decision |
| --- | --- | --- | --- | --- | --- |
| **OQ-1** | Which frontend runtime target will be used for development and the final demo? | Project owner | `T-04`, `T-20`, `README.md` | **Resolved (2026-12-19)** | **Physical Phone + Expo Go** (`http://<HOST_LAN_IP>:4000/api/v1`, same Wi-Fi, allow TCP `4000` through firewall) |
| **OQ-2** | Should restaurant images use remote placeholder URLs or locally bundled assets? | Project owner | `T-05a`, `T-07`, `T-17` | **Resolved (2026-12-19)** | **100% locally bundled category images**: 1 clean asset per core cuisine (`Nigerian`, `Suya and Grill`, `Swallow`, `Pepper Soup`, `Jollof`, `Continental`, `Desserts`) + 1 generic fallback (`8` total) |
| **OQ-3** | Will the demo deliverable be a screen recording, screenshots, or both? | Project owner | `T-21`, `README.md` | **Resolved (2026-12-19)** | **Both:** 4–6 crisp screenshots embedded directly in `README.md` (Discovery, Active Filter Chips, Empty/Error Retry, Detail + Reviews, Submit Review/Auth) plus a link to a 2–3 min Loom/unlisted screen recording right below them |
| **OQ-4** | Should `GET /api/v1/restaurants` also support an optional `city` or `neighborhood` filter in MVP, or strictly keep the 5 specified filter categories (`cuisine`, `priceTier`, `minRating`, `dietary`, `openNow`)? | Project owner | `SPEC.md`, `T-08` | Open | Default: keep 5 specified filters only |
| **OQ-5** | Should a single user be allowed to leave multiple reviews on the same restaurant or be limited to one review per restaurant? | Project owner | `T-15`, `ADR-004` | Open | Default: multiple allowed per `ADR-004` |
| **OQ-6** | What concrete p95 latency target (if any) should be verified locally during testing (e.g., `< 200ms` for seeded 55-row queries)? | Project owner | `SPEC.md` `NFR-7` | Open | Pending target number |
| **OQ-7** | Should the repository include an optional `docs/postman_collection.json` alongside `README.md` `curl` examples? | Project owner | `T-21` | Open | Default: `curl` first, Postman optional |
| **OQ-8** | What exact credentials should be used for the seeded local-dev demo account? | Project owner | `T-05b`, `README.md` | **Resolved (2026-12-19)** | **`demo@localbuka.test`** with a non-sensitive local-only password injected via `DEMO_USER_PASSWORD` in `.env` (documented explicitly as a seeded local test fixture in `README.md` only; never reuse any real password) |
