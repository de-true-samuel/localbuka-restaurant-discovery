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

## In Progress
- None — awaiting sign-off on Open Questions (`OQ-1`–`OQ-8` in `docs/PROBLEM.md` §6) before starting application code (`T-01`).

## Decisions Made
- Tech stack: TypeScript (`strict: true`), Node.js/Express, SQLite (`better-sqlite3`), Zod, `bcryptjs` + `jsonwebtoken` (`HS256`), React Native (Expo managed workflow) + React Navigation (`ADR-001`, `ADR-002`, `ADR-005`).
- Keyset cursor pagination with `id ASC` tie-breaker (`ADR-003`).
- Transactional rating/review_count recomputation; multiple reviews per user allowed in MVP (`ADR-004`).
- `snake_case` DB columns mapped to `camelCase` API DTOs; uniform error envelope (`ADR-006`).
- Static `is_open_now` boolean and image fallback strategy (`ADR-007`).
- Escaped `LIKE` wildcards across 3 fields + strict `"true"`/`"false"` boolean parsing (`ADR-008`).

## Known Issues / Open Questions
- `OQ-1` through `OQ-8` in `docs/PROBLEM.md` §6 are open (most importantly runtime target `OQ-1`, image strategy `OQ-2`, demo artifact format `OQ-3`, and demo account email `OQ-8`).
- `docs/REFLECTION.md` Q5 and Q6 require real human-authored entries after implementation.
- No `package.json` files or application code exist yet.

## Next Steps
1. Resolve key open questions (`OQ-1`, `OQ-2`, `OQ-3`, `OQ-8`) in `docs/PROBLEM.md`.
2. Start Milestone 1 (Walking Skeleton): execute `T-01` (Backend package & config scaffold), then `T-02`, then `T-03`.
3. Update task statuses in `docs/PLAN.md` and this log after each completed task.

## Gotchas
- On Android Emulator, `localhost` points to the emulator itself — use `http://10.0.2.2:4000/api/v1`.
- On a physical phone (Expo Go), use the host LAN IP and verify firewall access on TCP `4000`.
- Never commit `.env` files or `.sqlite` / `.sqlite-wal` / `.sqlite-shm` databases.
