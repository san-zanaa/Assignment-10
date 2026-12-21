# Project plan

Phase 0 audit date: 2026-12-21. Follow `AGENTS.md` sequentially, one phase per user instruction. The architecture audit describes the actual checkout and the proposed backend boundaries.

## Requirements inventory

| Requirement | Status | Evidence / next phase |
| --- | --- | --- |
| Next.js, TypeScript, Tailwind, shadcn, Lucide | done | Installed and configured |
| Shared design system and public shell | done | Nature tokens, Manrope, primitives, responsive public shell, reusable dashboard shell and states; Phase 1 |
| Illustrated nature identity, responsive states | partial | Phase 1 palette, flat leaf mark, typography and responsive states complete; Phase 2 original environmental artwork |
| Home and public services/categories/about/legal routes | partial | Starter `/` only; Phase 2 |
| Better Auth and MongoDB adapter | partial | Existing server/client and catch-all; Phase 3 |
| Live MongoDB connectivity and auth flow | blocked | Hardcoded URI; connection and end-to-end behavior unverified; Phase 3 |
| Express, Mongoose, validation, role/ownership API security | missing | Phase 3 onwards |
| Signup/login, three roles, admin seed, operator creation, JWT | missing | Phase 3 |
| Customer requests, snapshots, fee calculation, cancellation, profile, payment history | missing | Phase 4 |
| Admin categories, areas, operators, approvals and notifications | missing | Phase 5 |
| Operator assignment, scheduling, actual weights and fee finalization | missing | Phase 6 |
| Verified payments and retries | missing | Phase 7; gateway account required |
| Recycling processing and completion | missing | Phase 8 |
| Gemini assistant | missing | Phase 9; provider credentials required |
| Analytics, advanced filtering, notifications, hardening | missing | Phase 10 |
| End-to-end QA, deployment and submission README | missing | Phase 11 |

## Delivery checklist

| Phase | Status | Scope and acceptance gate | Required local commit |
| --- | --- | --- | --- |
| 0 | done | Inventory, current architecture, risks, environment template, baseline checks, preserve existing changes | `docs: document project architecture and delivery plan` |
| 1 | done | Central nature-inspired tokens, typography, primitives, layout, responsive navbar/footer, loading/empty/error/access states, keyboard/contrast checks | `chore: establish application foundation and design system` |
| 2 | missing | Illustrated home, About, Services, Categories, details and CTA, privacy/terms, typed temporary category adapter until APIs exist, no fake metrics, responsive and loading/error states | `feat: build public marketing website and service pages` |
| 3 | missing | Express/Mongo foundation, Better Auth, secure role creation, JWT, protected layouts, login/register, all three roles and invalid/expired tokens tested | `feat: implement authentication and role-based authorization` |
| 4 | missing | Customer summary, multi-step pickup, backend snapshots/pricing, own request list/details/cancellation, active categories/areas, ownership and validation tests, profile/payment history | `feat: implement customer collection request workflow` |
| 5 | missing | Real Admin overview, category/area/operator CRUD, approval/rejection/assignment, historical snapshots, notifications, admin-only access and active operator checks | `feat: implement admin operations and request management` |
| 6 | missing | Assigned request dashboard/list/detail, schedules, actual weights/proof, backend fees, assignment isolation and weight validation | `feat: implement operator scheduling and collection workflow` |
| 7 | missing | One gateway, backend session and verification, callbacks, amount matching, retries, idempotency, notifications | `feat: integrate verified collection payments` |
| 8 | missing | Paid-request recycling, per-category weight balance, partial processing and completion rules, summaries and notifications | `feat: implement waste recycling and completion workflow` |
| 9 | missing | Express AI endpoint, DB category context, server-only key, rate limits, chat/loading/error/retry and honest service information | `feat: add AI-powered recycling assistant` |
| 10 | missing | Real scoped aggregations, search/filter/sort/pagination, notifications, audit events, security headers/CORS/rate limits, indexes, ownership tests | `feat: add analytics, notifications, and operational hardening` |
| 11 | missing | Critical role workflows, invalid access/payment/recycling cases, responsive/accessibility QA, production builds, setup/deployment README and safe demo account procedure | `test: complete QA and prepare deployment` |

At every phase run existing lint, typecheck, tests and build; verify responsive layouts and relevant flows; record failures and external blockers; update this plan and CHANGELOG; review status, unstaged and staged diff checks, stage only the phase files and commit locally. Phase 0 is documentation-only; the existing starter has no product workflow to exercise. No visual redesign or application changes are included.

## Visual acceptance for Phases 1–2

- Use `AGENTS.md` section 9's nature palette: forest `#145B36`, leaf `#218B4E`, green `#39A85A`, light-green `#83C96B`, lime `#B9D96B`, mint `#DDF0D2`, cream `#F7F3E9`, warm-white `#FFFCF5`, ink `#173B2A`, muted `#647567`, yellow `#F4C34E` (small accents). Centralize accessible semantic tokens.
- Build a coherent original flat vector illustration family with stylized people, trees, hills, foliage, recycling bins and collection vehicles. Use bold friendly sans-serif typography, organic landscapes, warm backgrounds and restrained motion with reduced-motion support.
- Preserve the user's hero composition explicitly: **two people sorting waste on the right side, and exactly one recycling truck moving from right to left**. Keep the headline and two CTAs in clear negative space. Recompose for mobile so people, truck and text remain legible. Use original art only; review existing GIF assets and their provenance first.
- Home sequence: hero, active categories, why choose us, actual pickup steps, environmental awareness, service coverage and trust/real impact information, FAQ/final CTA, footer. Use original category and process illustrations in a consistent style. No fabricated metrics, testimonials, partner logos or contact details. Verify EcoTrack Manager, CleanBD and e-Bhangari references before implementing their applicable ideas.
- Dashboards use cream/warm-white, forest navigation and readable tables/forms/statuses with small illustrated accents. Check mobile, tablet and desktop layouts, keyboard focus, semantic HTML and contrast.

## Phase 0 baseline and next phase

Initial branch `master`, HEAD `c0fe825`. Pre-existing changes to `AGENTS.md`, `package.json`, `package-lock.json`, and untracked auth files and GIF assets belong to the user's working tree. Preserve and exclude them from the Phase 0 commit. No staged changes existed initially.

- `node --version`, `npm.cmd --version`, `npm.cmd ls --depth=0`: passed.
- `npm.cmd run lint`: passed.
- `npm.cmd run typecheck`: passed.
- `npm.cmd run build`: initially failed in sandbox when fetching Geist and Geist Mono from Google Fonts. The network-enabled retry passed, including compilation, TypeScript and static generation. Routes confirmed: `/`, `/_not-found` and `/api/auth/[...all]`.
- Tests: no test script or test files exist. Product flow and visual responsiveness checks are deferred to the implementation phases; only the starter page exists.
- `git diff --check`: passed, with existing line-ending warnings for package files.

Next phase upon user instruction: Phase 1, application foundation and design system. First recheck the working tree and baseline build; establish accessible tokens, shared UI primitives, shell, states and breakpoint checks. Defer public homepage artwork and marketing sections to Phase 2 and auth/backend implementation to Phase 3.

## Phase 1 acceptance and next phase

- [x] Centralized forest, natural greens, cream, warm-white, ink, yellow accent and semantic surface tokens, with readable Manrope typography, responsive utilities, medium radii and reduced-motion support. The light theme is the default; the existing dark theme shortcut uses matching semantic tokens.
- [x] Reusable button, labeled field, input, native select, textarea, card, badge, alert, Base UI dialog, responsive table, skeleton, loading, empty, error, unauthorized and access-denied states. Form fields receive matching label and description IDs via the `Field` render callback.
- [x] Public route group and shell with a shared brand mark, navbar, mobile navigation, footer and skip link. Existing starter page moved into the public route group with its `/` URL intact. Links for future routes will be activated with those routes. Footer supports link groups and configured contact details; no fabricated contact data.
- [x] Reusable dashboard shell with navigation and header slots; no dashboard pages or authentication changes.
- [x] Production build passes using vendored open-licensed Manrope instead of network font loading. Existing dependencies reused, no packages added.
- [x] `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` passed. Initial remote font build failed; local font resolves this dependency.
- [x] Edge production-browser checks passed at 375, 768 and 1440 px: no horizontal overflow, correct menu mode, footer visible, cream background and Manrope font; visual screenshots reviewed. On mobile, navigation opened, focused its contents, closed on Escape and restored focus, and closed on Home selection. Existing theme hotkey worked; missing route returned HTTP 404 with a Home recovery link; no browser JavaScript errors.
- [x] Calculated contrast for ink on cream (11.18:1), primary text on forest (7.95:1), muted text on cream (5.72:1), success (6.77:1), warning (6.29:1), danger (5.86:1), footer text (6.77:1) and input border on warm-white (3.50:1). Checked dark semantic text pairs (minimum 4.97:1). These are token checks, with broader accessibility testing in later phases.
- [x] No test script in repository. Browser checks were temporary verification against the existing starter, not product end-to-end tests. All primitives are covered by strict typecheck; interactive dialogs and navigation were exercised in the shell. Future form/table and state integration will be checked when their pages are built.

Next phase upon user instruction: Phase 2, public marketing website and service pages. Review the specified reference sites, develop the original nature illustration family and hero with the two people on the right and exactly one right-to-left recycling truck, then implement the public routes and category adapter in the existing shell.
