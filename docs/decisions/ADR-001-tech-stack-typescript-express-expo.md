# ADR-001: Single-Language TypeScript Stack (Express + React Native Expo)

- **Date:** 2026-12-19
- **Status:** Accepted

## Context
The LocalBuka Restaurant Discovery feature must be built end-to-end (API + DB + auth + reviews + mobile UI + tests) within a **6–8 hour** focused engineering budget at **$0 cost**.

## Options Considered
1. **TypeScript across Express + React Native (Expo managed workflow):** Single language, strict DTO contracts, fast iteration, works on simulators, Expo Go, or web fallback.
2. **Separate backend language (Python/Go) + React Native:** Strong runtime characteristics, but splits cognitive load, tooling, and type definitions across two ecosystems.
3. **Bare React Native / Flutter:** Greater native control, but slower setup and higher risk of native toolchain failures within 6–8 hours.

## Decision
Use TypeScript (`strict: true`) end-to-end with Node.js (current LTS) + Express on the backend and React Native (Expo managed workflow) + React Navigation (Native Stack) on the frontend.

## Consequences
+ Fast refactoring and strict contract alignment between backend and frontend DTOs.
+ Universal Jest testing ecosystem (`Supertest` on backend, React Native Testing Library on frontend).
+ Expo web fallback (`maxWidth: 480`) mitigates missing emulator/device hardware if disclosed in `README.md`.
- Managed Expo workflow trades away low-level native modules (not needed for MVP).

## What Would Change This Decision
A requirement for custom native SDK integrations, multi-platform desktop parity, or a long-term team standardized on another backend runtime.
