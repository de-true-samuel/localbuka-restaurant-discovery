# ADR-010: Accessibility Audit & WCAG Contrast Standards
- **Date:** 2026-12-19
- **Status:** Accepted

## Context
Baseline accessibility (`NFR-8`) was implemented during MVP, including `>= 44pt` touch targets and core labels. A systematic post-MVP audit (`B-02`) is needed to verify color contrast ratios, screen-reader semantics, live-region announcements, state reporting, and dynamic font scaling across every screen and component without adding runtime dependencies.

## Options Considered
1. **Install a third-party accessibility wrapper or UI kit:** Adds bundle size and refactoring risk for features React Native already supports natively.
2. **Zero-dependency audit of tokens and React Native accessibility props:** Directly tests and improves contrast, roles, labels, hints, states, live regions, and layout resilience using built-in props and existing React Native Testing Library assertions.

## Decision
Perform a zero-dependency accessibility pass covering `frontend/src/theme/tokens.ts` and all screens/components (`SearchHeader`, `FilterControlsBar`, `FilterModal`, `ActiveFilterChips`, `RestaurantCard`, `StateViews`, `ReviewList`, `ReviewForm`, `DiscoveryScreen`, `RestaurantDetailScreen`, `AuthModalScreen`):
- Enforce WCAG contrast `>= 4.5:1` for normal text and `>= 3:1` for large text, adjusting any failing token pair minimally.
- Ensure interactive controls expose `accessibilityRole`, `accessibilityLabel`, and helpful `accessibilityHint` / `accessibilityState` (`selected`, `disabled`, `busy`, `checked`) where applicable.
- Set `accessibilityLiveRegion="polite"` on error, empty, offline/cache, and success banners so screen readers announce dynamic state changes.
- Provide descriptive per-star labels on the 1–5 star picker (e.g., `"Rate 3 out of 5 stars"`).
- Preserve `>= 44pt` touch targets and verify dynamic font scaling does not clip text.
- Lock key accessibility semantics with React Native Testing Library assertions.

## Consequences
+ Zero new dependencies and improved usability for VoiceOver/TalkBack and low-vision users.
+ Automated tests guard against accidental regressions in roles, labels, and states.
- Manual VoiceOver/TalkBack traversal on physical hardware remains a recommended spot-check alongside automated props assertions.

## What Would Change This Decision
Adopting a shared cross-platform design system package with pre-audited tokens and focus-management primitives.
