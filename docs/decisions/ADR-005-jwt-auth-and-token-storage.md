# ADR-005: `bcryptjs` + Pinned `HS256` JWT Auth & Platform Token Storage

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Reviews require authenticated identity (`sub`), passwords must never be stored in plaintext, and the package must install reliably on Windows, macOS, and Linux without native compiler issues.

## Options Considered
1. **`bcryptjs` (cost 10) + `jsonwebtoken` (`HS256`) + `expo-secure-store` (web `localStorage` fallback):** Pure JS portability, simple stateless verification, OS keystore protection on mobile.
2. **`argon2` native bindings:** Stronger memory-hard hashing, but higher risk of native build failures during a short assessment window.
3. **Session cookies + Redis/DB session table:** Easier server-side revocation, but adds extra server state and mobile cookie handling complexity.

## Decision
Use `bcryptjs` (cost 10) with password length bounds `8..72` (avoiding bcrypt 72-byte truncation DoS), pin `HS256` explicitly in both `jwt.sign` and `jwt.verify` with minimal `{ sub, iat, exp }` claims, require `JWT_SECRET` >= 32 chars at startup, return distinct `TOKEN_EXPIRED` vs `UNAUTHORIZED` errors, and use `expo-secure-store` on native (`localStorage` fallback on web only, transparently documented).

## Consequences
+ Zero native build friction across OSes.
+ Clean `401 TOKEN_EXPIRED` draft-preservation UX on mobile.
- `localStorage` on web is exposed to XSS if XSS occurs; production web requires `httpOnly`, `Secure`, `SameSite=Lax` cookies and short-lived access + rotated refresh tokens.

## What Would Change This Decision
Moving to production web deployment or needing instant token revocation / stronger memory-hard hashing (`argon2id`).
