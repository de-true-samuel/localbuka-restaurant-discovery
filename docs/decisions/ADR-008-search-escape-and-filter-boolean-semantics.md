# ADR-008: Escaped `LIKE` Search & Strict Boolean Filter Semantics

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Common query-parameter bugs in discovery APIs include SQL `LIKE` wildcard injection (`q=%` returning the entire table) and JavaScript coercion bugs (`Boolean("false") === true`, `Number("") === 0`).

## Decision
- Search `q` (trimmed, max 100 chars) performs case-insensitive `LIKE` matching across `name`, `cuisine` name, AND `short_description`, escaping `\`, `%`, and `_` with `ESCAPE '\'`.
- `openNow` uses a strict Zod enum `z.enum(["true", "false"])` (rejecting `"1"`, `"maybe"`, or empty string with `400`).
- Numeric filters (`priceTier`, `minRating`, `limit`) validate raw string format before parsing.
- Multi-value categories (`cuisine`, `priceTier`, `dietary`) use **OR within** a category and **AND across** categories.

## Consequences
+ Predictable, safe filtering with zero wildcard leaks or coercion bugs.
+ Clear `400 VALIDATION_ERROR` responses with `fieldErrors`.
- Leading-wildcard `LIKE '%term%'` does not use B-tree indexes (mitigated for 55 rows; replaced by Postgres FTS / search engine at scale).

## What Would Change This Decision
Scaling beyond ~5k–50k rows, where PostgreSQL `pg_trgm`/`tsvector` or a dedicated search index replaces `LIKE`.
