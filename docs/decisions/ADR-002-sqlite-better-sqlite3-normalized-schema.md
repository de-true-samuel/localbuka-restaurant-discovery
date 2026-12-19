# ADR-002: SQLite (`better-sqlite3`) with Normalized Join Tables

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
We need a relational database supporting foreign keys, transactions, indexed filtering/sorting, and deterministic isolated test databases with zero paid hosting or Docker overhead.

## Options Considered
1. **SQLite via `better-sqlite3` (raw parameterized SQL + SQL DDL):** Zero cost, no container setup, synchronous fast queries, trivial `:memory:` test isolation, explicit SQL portability to PostgreSQL.
2. **PostgreSQL (Docker / free cloud tier):** Production-aligned, supports `pg_trgm`/`tsvector`, but adds setup friction, cold-start latency, or local Docker requirements.
3. **JSON columns/strings for cuisines & dietary options:** Simpler schema, but weak indexing, substring collision bugs, and awkward Postgres migration.

## Decision
Use SQLite via `better-sqlite3` with `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, raw parameterized SQL, explicit `schema.sql` migrations, and normalized join tables (`restaurant_cuisines`, `restaurant_dietary_options`).

## Consequences
+ Zero-friction reviewer setup (`npm run migrate && npm run seed`).
+ Accurate indexed multi-value filtering without substring collisions.
+ Fast, fully isolated `:memory:` test runs.
- Single-writer locking and lack of native full-text search make PostgreSQL mandatory at scale (see [OPERATIONS.md](../OPERATIONS.md) §1).

## What Would Change This Decision
Production launch, concurrent write workloads, or moving past ~50k rows / needing full-text or PostGIS geospatial search.
