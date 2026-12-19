# ADR-013: Render Free-Tier Backend Deployment
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
A reviewer may prefer testing the mobile app against a live HTTPS API without cloning and booting the backend locally, while staying strictly within the `$0` cost constraint (`B-05`).

## Options Considered
1. **Render Free Web Service (Node 22/24):** Simple Git-based deploys, Blueprint config (`render.yaml`), native HTTPS, built-in health checks (`/api/v1/health`), and `$0` free tier.
2. **Paid managed host / Postgres add-on:** Eliminates ephemeral filesystem resets and cold starts, but violates the `$0` budget.
3. **Local-only runtime:** Zero hosting risk, already verified via `T-22`, but lacks a public HTTPS demo URL.

## Decision
Add `backend/render.yaml` targeting a **Render Free Web Service** (Node runtime):
- Build command: `npm ci && npm run build`
- Start command: `npm run migrate && npm run seed && npm start`
- Health check path: `/api/v1/health`
- Environment configuration: `NODE_ENV=production`, `TRUST_PROXY=1`, `DATABASE_URL=./data/localbuka.sqlite`, plus secrets configured exclusively in the Render dashboard (`JWT_SECRET`, `DEMO_USER_PASSWORD`, `CORS_ORIGIN`) — never committed to Git.
- Explicitly document in `README.md` and `OPERATIONS.md` that **free-tier ephemeral filesystems reset SQLite on every restart or redeploy**, so `migrate` + idempotent `seed` run automatically on boot; the API always comes up seeded with 55 restaurants, while newly created users/reviews persist only until the next container restart.

## Consequences
+ `$0` public HTTPS deployment option with reproducible Blueprint config.
+ `TRUST_PROXY=1` ensures rate limiting (`ADR-009`) keys on real client IPs behind Render's proxy.
- Free-tier cold starts may add latency after inactivity (potentially approaching or briefly exceeding the client's 10s timeout on the very first wake-up request).
- Ephemeral disk means user-generated reviews are non-durable across restarts/redeploys.

## What Would Change This Decision
Moving beyond assessment/demo traffic — attach managed PostgreSQL and upgrade to a persistent always-on instance.
