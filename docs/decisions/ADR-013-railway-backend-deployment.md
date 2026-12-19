# ADR-013: Railway Backend Deployment
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
A reviewer may prefer testing the API and mobile app against a live HTTPS backend without booting the backend locally, while staying strictly within the `$0`/free-tier assessment constraint (`B-05`).

## Options Considered
1. **Railway Web Service (Node 22/24, `backend/railway.json`):** Simple Git-based deploys, native HTTPS, built-in health checks (`/api/v1/health`), automatic `PORT` injection (`8080`), and fast cold boot.
2. **Paid managed host / Postgres add-on:** Eliminates ephemeral filesystem resets, but violates the `$0` budget.
3. **Local-only runtime:** Zero hosting risk (already verified via `T-22`), but lacks a public HTTPS demo URL.

## Decision
Deploy the backend on **Railway** at `https://localbuka-restaurant-discovery-production.up.railway.app` and commit `backend/railway.json`:
- Build command: `npm ci && npm run build`
- Start command: `node dist/db/migrate.js && node dist/db/seed.js && node dist/server.js` (compiled JS — avoids `tsx` overhead in production boot)
- Health check path: `/api/v1/health`
- Port note: Railway injects `PORT=8080`, so Public Networking targets port `8080`.
- Environment configuration: `NODE_ENV=production`, `TRUST_PROXY=1`, `DATABASE_URL=./data/localbuka.sqlite`, plus secrets configured exclusively in the Railway dashboard (`JWT_SECRET`, `DEMO_USER_PASSWORD`, `CORS_ORIGIN`) — never committed to Git.
- Explicitly document in `README.md` and `OPERATIONS.md` that **ephemeral container filesystems reset SQLite on every restart or redeploy**, so compiled `migrate` + idempotent `seed` run automatically on boot; the API always comes up seeded with 55 restaurants, while newly created users/reviews persist only until the next container restart.

## Consequences
+ Live HTTPS API URL verified end-to-end across discovery, `sort=distance`, error envelopes, and `RateLimit-*` headers.
+ `TRUST_PROXY=1` ensures rate limiting (`ADR-009`) keys on real client IPs behind Railway's proxy.
- Ephemeral disk means user-generated reviews are non-durable across restarts/redeploys.

## What Would Change This Decision
Moving beyond assessment/demo traffic — attach managed PostgreSQL and configure persistent hosting.
