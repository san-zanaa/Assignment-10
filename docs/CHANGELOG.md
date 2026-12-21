# Changelog

## Phase 1 — Foundation and design system

- Established the nature-inspired light and dark semantic palette, responsive spacing, typography, focus and reduced-motion styles.
- Self-hosted Manrope with its SIL Open Font License, eliminating the build-time Google Fonts dependency.
- Added reusable buttons, labeled form controls, cards, status badges, alerts, dialogs, scrollable tables and UI states using the existing component stack and Lucide icons.
- Established the public route group, shared navigation, footer and reusable dashboard shell. The existing starter page and theme shortcut remain available.
- Passed lint, strict TypeScript, offline production build, responsive browser checks at 375, 768 and 1440 px, mobile navigation keyboard/focus checks, theme toggle and 404 recovery. See the project plan for scope and contrast results.

## 2026-12-21 — Phase 0

- Audited the existing Next.js starter, dependencies, configuration, auth and MongoDB scaffold, routes, assets, and Git working tree.
- Documented architecture, implementation status, outstanding work, ordered phases, quality gates, and the nature-inspired hero composition.
- Added a secret-free environment example with current and planned variables. Existing authentication work and application files were preserved.
- Baseline lint, typecheck, dependency inventory and production build passed. The build required a network-enabled retry to download Google Fonts.
