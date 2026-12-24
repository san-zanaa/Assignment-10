# Project plan

## Role-based notification system

- [x] Add MongoDB-backed notifications with recipient/role/dataset filters, history pagination, unread counts, read-one/read-all, and per-user deletion.
- [x] Generate Customer, Operator, and Admin notices from successful Better Auth and Express lifecycle writes; seed deduplicated demo notices.
- [x] Add the Navbar bell, role-specific notification pages, related request navigation, and visibility-aware polling.
- [ ] Wire live payment-status notices when the selected payment gateway introduces verified status writes. No live gateway event exists in the current API.

## Connected workflow verification

- [x] Exercise all three roles using Better Auth, Express and isolated MongoDB records.
- [x] Verify request ownership, scheduling, saved pricing, collection, exceptions, payment reads and recycling. Compare reports with persisted records.
- [x] Check invalid input, expired sessions, missing records, slow responses and network recovery.
- [ ] Verify the payment gateway and the full lifecycle on one new request once a verified payment endpoint exists. See [workflow verification](WORKFLOW-VERIFICATION.md).

## Demo data

- [x] Reuse Better Auth and the existing API schemas for the demo seed, with insert-only writes and isolated booking and reporting scopes.
- [x] Show database-backed public categories, role-specific demo labels and an Admin dataset switch.
- [x] Check repeat runs, existing record preservation, ownership, payment isolation, recycling, all role pages and responsive layouts.
- [x] Document local credentials and the seed command in both repositories.

## Database persistence and Admin API integration

- [x] Audit the actual Better Auth and Express MongoDB configuration, credential linkage, JWT/CORS, every Admin list/detail/mutation path and the existing setup. Identified an unready Express process, blank optional date filters returning 400, and omitted `active` projections preventing valid pickups.
- [x] Use the same database variable precedence, load the backend environment consistently, retry failed initial database connections, sanitize backend error logs, and preserve meaningful API status/error feedback across Admin sections. Add real overview metrics through the existing analytics API.
- [x] Verify the configured database read-only, all nine Admin pages and authenticated endpoints, and real Customer registration, Admin-created Operator, account updates, category/area changes, pickup lifecycle, role isolation and persistence after both services restart in a disposable MongoDB database. No existing business record was changed. Frontend lint, TypeScript, production build and 65 backend tests passed.
- [ ] Existing accounts with missing/unrecognized roles require explicit owner review. Payment gateway and paid recycling execution remain in their existing delivery phases. Deployed services, if applicable, require the reachable API and matching authentication origins in their environment configuration.

## Public Navbar authentication state

- [x] Subscribe the existing public Navbar to Better Auth's shared session, showing guest actions only after unauthenticated state is confirmed. Use an initials-based account dropdown with role-specific dashboard/profile links and the shared logout flow.
- [x] Preserve static public routes and responsive navigation, with loading and retry states and an expiry-triggered session recheck. Verify Customer, Admin and Operator login, refresh, client navigation without repeated session requests, logout, expired sessions, mobile and desktop menus and API role isolation using a disposable MongoDB database and Edge.
- [x] Frontend lint, TypeScript, production build and all 60 backend tests passed.

## Initial Admin account configuration

- [x] Move the existing one-time Admin seed into the Express backend with an environment-configured `npm run seed:admin` command. Keep the frontend command as a local compatibility entry point.
- [x] Preserve existing Admin accounts on repeated runs, reject email conflicts and additional Admin accounts, and use Better Auth registration to hash credentials for new accounts.
- [x] Verify the configured active Admin and the user-authorized password reset through Better Auth hash verification, common-page browser login, Admin dashboard redirection and logout. Isolated MongoDB checks covered fresh creation, idempotency, conflicts and public role injection. Lint, typecheck, build and all 60 backend tests passed.

## Role-based authentication and dashboard redirection

- [x] Use one email/password sign-in form and server-verified account role for all three dashboard destinations. Deny missing, unrecognized and inactive roles. Keep dashboard navigation role-specific.
- [x] Restrict public registration to customers and operator creation to authenticated administrators. Provide the environment-configured one-time `npm run seed:admin` command.
- [x] Preserve independent Express JWT, live session and ownership checks. Require an explicit stored role and invalidate the session at logout.
- [x] Frontend lint, TypeScript, production build and 60 backend tests passed.
- [x] Verified all three role redirects, wrong-role and anonymous dashboard/API access, invalid credentials, public signup role injection, existing customer and Admin-created operator login, refresh, logout revocation, one-time Admin creation and invalid/missing role denial using isolated MongoDB and Edge browser checks. Removed all disposable databases. Password recovery is unavailable in the current authentication configuration.

## Operator collection history (Phase 6)

- [x] Add an Operator-only history page with search, category/status filters, Bangladesh collection-date range, newest/oldest sorting, server pagination and matching counts. Display saved dates, locations, status and weights without creating another history collection.
- [x] Scope history aggregation by verified Operator assignment and collected lifecycle statuses. Reuse actual collection timestamps and recorded COLLECTED events for older requests. Add the operator history index to the existing pickup index setup and a read-only mode in the existing request detail route.
- [x] Verify ownership, search/date/category/status filters, stable pagination, invalid parameters, empty results, historical detail access and completed-record write protection against isolated fixtures and a live MongoDB test database. Production frontend and Express API, lint, typecheck, build, all 58 backend tests and authenticated Edge layout checks at 320, 768 and 1440 px passed. Remove the isolated test database.

## Operator recycling weight breakdown (Phase 8)

- [x] Add the recycling queue and category-specific breakdown forms for paid assigned requests, with integer-hundredth validation, remaining weight, saved read-only values and category processing progress.
- [x] Enforce verified Operator assignment and both paid request/payment statuses. Record balanced category weights and processing actor/time, and atomically complete the request only when every category is processed and balanced. Preserve actual weights and pricing.
- [x] Show recorded breakdowns in Operator history and Admin pickup details. Reuse Admin Recycling Management and Customer recycling impact data and validation. Verify invalid/missing weights, unauthorized requests, concurrent/duplicate submissions, partial/completed processing and read models using isolated backend fixtures. Browser component checks passed at 320, 768 and 1440 px; lint, typecheck, build and all 56 backend tests passed.
- [ ] Verify the paid end-to-end workflow after the payment gateway is implemented. Live authenticated paid database/browser integration remains unverified.

## Operator actual weight recording (Phase 6)

- [x] Add category-specific actual-weight recording to the existing assigned pickup detail route, with positive 0.01–10,000 kg validation, two-decimal precision and differences from saved estimates. Show collected weights in assigned requests and Operator overview.
- [x] Enforce verified assignment and unpaid `COLLECTED` status. Require every saved category, preserve existing recorded weights and price snapshots, compute the final fee on Express, and atomically finalize weights and the audited `AWAITING_PAYMENT` transition without changing payment status. Revalidate relevant Operator, Customer and Admin pages.
- [x] Verify validation, denied roles and ownership, invalid request numbers, concurrent and stale submissions, immutable snapshots and refreshed Operator/Customer/Admin read APIs with isolated backend fixtures. Browser test the real weight form at 320, 768 and 1440 px with isolated fixtures. Lint, typecheck, production build and all 54 backend tests passed. Live authenticated MongoDB/browser integration remains unverified.

## Operator collection status updates (Phase 6)

- [x] Enhance the existing Operator collection confirmation for `SCHEDULED` to `COLLECTED`, with current/new status, duplicate-click prevention, feedback, and status-based action visibility. No unsuccessful-pickup transition exists. Payment readiness still depends on the separate actual-weight and final-fee workflow.
- [x] Use an atomic update scoped by verified Operator identity and current status, persisting the previous status, new status, actor and timestamp. Invalidate Operator and Customer request views after collection.
- [x] Verify valid/invalid transitions, denied roles and ownership, missing/invalid IDs, rejected privileged fields, concurrent confirmation, history and refreshed read models using isolated backend fixtures. Verify responsive confirmation UI and retry behavior with an isolated browser fixture at 320 and 1440 px. Lint, typecheck, production build and all 52 backend tests passed. Live authenticated MongoDB/browser integration remains unverified.

## Operator customer and pickup details (Phase 6)

- [x] Extend the existing assigned-request detail route with safe tap-to-call, pickup contact and instructions, chronological recorded history, loading and access/error states, and links to assigned requests and pickup schedule.
- [x] Restrict the Express detail projection to operational fields and keep authentication and ownership checks in the existing middleware and query. Preserve the existing scheduled-to-collected action and Admin-controlled scheduling.
- [x] Verify signed-token role and ownership checks, invalid/missing request numbers, minimal disclosure and missing optional fields with isolated backend fixtures. Verify the rendered detail component at 320, 768 and 1440 px with Edge using isolated frontend fixtures. Live authenticated database/browser integration remains unverified.

## Operator pickup schedule (Phase 6)

- [x] Add an Operator-only `/operator/schedule` with day, week and month calendar views, date navigation, today highlighting, time-sorted daily details, and filterable upcoming assigned pickups.
- [x] Add read-only schedule statistics and calendar/upcoming data from an Express API scoped to the authenticated Operator. Preserve Admin-controlled pickup dates/times; no schedule-change request workflow exists in the current system.
- [x] Verify Dhaka date boundaries, bounded schedule ranges, status filters, own-operator query scope, Operator middleware, lint, typecheck, production build, backend syntax and tests. Responsive styles are breakpoint-based; live authenticated database/browser testing was unavailable.

## Operator assigned pickup requests (Phase 6)

- [x] Add Operator-only assigned request list and detail routes, with search by request/customer, status/category/pickup-date filters, pickup/creation sorting, responsive table/cards, and server-side pagination.
- [x] Scope list statistics, category options, request details, and collection updates to the authenticated Operator in Express. Cross-operator detail requests return not found.
- [x] Add confirmation for scheduled-to-collected transitions. Persist collection time and status history atomically; no client weight, payment, fee, customer, status, or assignment fields are accepted. Actual weight recording remains a separate unimplemented workflow.
- [x] Lint, strict TypeScript, production build, Express syntax, and backend authorization/filter/transition validation tests passed. Responsive styles are breakpoint-based; no live authenticated database/browser test was available in this change.

## Request waste pickup (Phase 4)

- [x] Customer-only `/dashboard/request-pickup` with multi-category waste details, authenticated contact name, pickup information, live catalogue options, fee review and saved request confirmation. Existing dashboard links now open the pickup page.
- [x] Express catalogue and submission APIs validate active categories and service areas, calculate fees in BDT, snapshot category pricing and customer/pickup data, enforce `REQUESTED` and `UNPAID`, and prevent duplicate writes using customer-scoped idempotency keys and unique indexes.
- [x] Verified isolated MongoDB submission, pricing and snapshot changes, duplicate/concurrent retries, ownership and role denial, field validation, unsupported options, loading, empty/error and success states, responsiveness at 320/768/1440 px, lint, typecheck, production build and Express syntax.
- [ ] Live booking requires admin-supplied active priced categories and service areas. My Requests filtering/detail/cancellation and customer profile editing remain part of the customer workflow delivery checklist.

## Customer dashboard overview (Phase 4)

- [x] Responsive customer workspace, session-backed profile, collection summary, recent request details and paginated payment history, recycling impact and quick navigation.
- [x] Express read-only overview endpoint with Better Auth JWT verification, live session and customer-role checks, customer-owned aggregation and genuine loading, empty and error states. No live pickup, payment or recycling records existed at inspection.
- [x] Verified isolated MongoDB data, ownership and role boundaries, logout revocation, verified payment aggregation, pagination, and responsive browser checks (320, 768, 1440 px). Lint, typecheck, frontend production build and Express syntax checks passed.
- [ ] Next customer phase: implement the real pickup request creation workflow using active categories, service areas and saved backend prices. Profile editing, notification delivery, payments and recycling operations remain in their assigned phases.

## Sign-in page refinement (Phase 3)

- [x] Responsive illustrated sign-in page matching the signup palette and shared components, with real email/password authentication and session-supported Remember Me.
- [x] Verify a backend session before redirection. Tested customer, operator and admin sign-in, invalid credentials, role boundaries, persistence, logout compatibility and public signup role enforcement against disposable MongoDB fixtures. All test databases were cleaned up.
- [x] Lint, typecheck, production build and browser layout checks at 320, 768 and 1440 px passed. The separate Express service currently exposes health and readiness endpoints; domain authorization and JWT work remain part of the Phase 3 delivery checklist.

## Public visual polish

- [x] Add shared scroll-triggered entrances, staggered floating cards and hover lifts across the public pages, including the footer.
- [x] Refine narrow-screen category grids, pickup buttons, navigation, process cards and detail illustrations. Keep the existing nature-inspired illustration family and support reduced-motion preferences.
- [x] Responsive browser checks at 320, 768 and 1440 px across Home, About, Services, Waste Categories, category details, Login, Register, Privacy and Terms found no horizontal overflow.
- [x] Confirmed scroll-triggered reveal and floating animation in production Edge, sticky navigation, and disabled animations with reduced-motion emulation.

Phase 0 audit date: 2026-12-21. Follow `AGENTS.md` sequentially, one phase per user instruction. The architecture audit describes the actual checkout and the proposed backend boundaries.

## Requirements inventory

| Requirement | Status | Evidence / next phase |
| --- | --- | --- |
| Next.js, TypeScript, Tailwind, shadcn, Lucide | done | Installed and configured |
| Shared design system and public shell | done | Nature tokens, Manrope, primitives, responsive public shell, reusable dashboard shell and states; Phase 1 |
| Illustrated nature identity, responsive states | done | Phase 2 uses supplied hero artwork with a separate animated truck and original category, workflow and neighbourhood vector illustrations |
| Home and public services/categories/about/legal routes | done | Public pages, category details, informational privacy/terms and login/register availability notices |
| Active category and service area API integration | partial | Typed preview catalog adapter; verified categories, prices and service areas require the domain APIs in Phases 4–5 |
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
| 2 | done | Illustrated home, About, Services, Categories, details and CTA, privacy/terms, typed temporary category adapter until APIs exist, no fake metrics, responsive and loading/error states | `feat: build public environmental website` |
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
- Home sequence: hero, active categories, why choose us, actual pickup steps, environmental awareness, service coverage and trust/real impact information, FAQ, footer. Use original category and process illustrations in a consistent style. No fabricated metrics, testimonials, partner logos or contact details. Verify EcoTrack Manager, CleanBD and e-Bhangari references before implementing their applicable ideas.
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

## Phase 2 acceptance and next phase

- [x] Home, About, Services and Waste Categories pages use the Phase 1 public shell, Manrope and nature-inspired design tokens. Home includes hero, categories, reasons to choose Smart Waste, illustrated workflow, environmental education, service areas, FAQ, final CTA and footer. The category details route shows example materials and preparation guidance. Privacy and terms are informational previews pending the operational service policy. Login and Register lead to availability notices without forms, session changes or booking.
- [x] Inspected the existing 553 × 309, nine-frame `public/assets/hero.gif` (180 ms frames, finite loop) and `logo.gif`. The supplied hero already matches the two-person, single-truck composition. Extracted the original stationary scene and truck frame to PNG files, masked one truck layer, and used a nine-second linear transform loop with a phase offset, pause/play and stationary reduced-motion presentation. The original GIF and logo remain intact. Source resolution is limited to 553 × 309; obtain a higher-resolution layered version if larger-than-native artwork is required at launch.
- [x] Created six original category SVGs, four workflow SVGs and two neighbourhood SVGs locally using the nature palette. No external artwork, imagery, metrics, testimonials or partner claims were imported. Category catalogue clearly marked preview; no active service areas, category prices or collection statistics are available, so the UI uses explanatory copy.
- [x] Reusable marketing sections and typed `lib/public-categories.ts` adapter return only active preview entries. Suspense fallback, error with reload, empty state, and unknown category 404 are implemented. The only existing API is Better Auth; the real category and area adapter can be connected when the domain backend is implemented.
- Reference review: [CleanBD](https://cleanbd.vercel.app/) shows structured stakeholder, problem/solution and process sections; [e-Bhangari](https://ebhangari.com/) shows material-specific services and pickup flow. [EcoTrack Manager](https://ecotrack-manager.vercel.app/) search-indexed presentation emphasizes operational clarity; the direct page yielded no readable text on review. Used the structural ideas and original content; no reference statistics or capabilities were adopted as platform claims.
- [x] `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` passed. The final build generated the four public pages, six category details, the information and availability routes, and preserved the existing auth handler. No dependencies added.
- [x] Production Edge browser checks passed on Home, About, Services, Waste Categories and a category detail at 375, 768 and 1440 px. Every page had one main heading, no horizontal overflow, correct responsive navigation, and all illustrations loaded. Reviewed desktop/mobile screenshots including the hero, category art and neighbourhood illustration.
- [x] Verified one animated truck element, infinite loop, decreasing horizontal position, stationary background, pause/resume, and static reduced-motion mode. FAQ opened and closed with Enter; mobile navigation restored focus on Escape and closed on link selection. Category detail and pickup CTA led to working routes; account notices contain no forms. All 25 discovered internal link destinations, six category detail routes and legal information routes returned HTTP 200; unknown category returned 404. No browser JavaScript errors.
- [x] Preview loading/empty/error branches are implemented and typechecked; real API failure and live availability/booking integration remain deferred to domain backend phases. Existing repository has no automated test script; browser QA was a temporary production-server check.

Next phase upon user instruction: Phase 3, authentication and role-based authorization. Connect real login/register, Better Auth/MongoDB configuration, Express JWT and role checks, and secure initial Admin and Operator creation foundation. Pickup bookings remain a Phase 4 workflow.

## Public website section review

The project owner requested section-by-section review and individual local commits before moving to the next section. The website brand is EcoCycle, using the existing `public/assets/logo.gif`. Preserve the existing implementation and review/refine each section in this order:

- [x] Navbar (EcoCycle brand, supplied logo, centered desktop navigation, account actions and mobile menu).
- [x] Hero (full-width supplied `public/assets/hero.png` still image at 1672 × 941, headline and CTAs on the left). On narrow screens the full landscape is anchored below the left-aligned text to preserve both characters. Lint, typecheck, production build and image optimization endpoint passed. Local headless browsers failed to start, so visual verification of the replacement is pending.
- [x] Waste categories (cream section, larger original SVG illustrations in mint panels, balanced responsive cards with aligned detail actions and optional price per kg). Existing six preview categories, catalogue adapter, category routes and loading/empty/error states preserved. Lint, typecheck, production build and Edge checks at 1440, 768, 375 and 320 px passed, including image loading, action alignment, no overflow, reduced-motion styles, keyboard navigation and category link destinations.
- [x] Why choose us (approved design preserved; aligned card descriptions in the three-column layout, slightly reduced horizontal card padding at narrower three-column breakpoints, and associated the section with its heading for accessibility). Lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375 and 320 px passed. All existing text and icons verified on Home and the shared About section; no overflow or runtime exceptions.
- [x] How it works (approved four-step design and original illustrations preserved; aligned desktop descriptions when step titles wrap, clarified preferred pickup date/time, per-category actual weights and saved prices, and verified payment before recycling results). Lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375 and 320 px passed. Verified step order, descriptions, illustrations, responsive columns, Home and Services sections, and footer anchor navigation; no overflow or runtime exceptions.
- [ ] Environmental impact.
- [x] Service areas (revised following owner feedback with a centered heading, original panoramic neighbourhood collection illustration and light integrated coverage strip). Existing pending-coverage status, planned Bangladesh region and collection journey link retained. No verified service-area data or API exists yet. Lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px passed, including illustration fit, CTA and illustration hover, reduced motion, keyboard navigation, shared Services section and footer anchor. No visible overflow or runtime exceptions.
- [x] FAQ (mint section, warm-white accordion cards, original recycling conversation illustration, first answer open by default, accessible question buttons and smooth reduced-motion-aware panels). Existing five questions retained, pricing and recycling descriptions clarified to match the planned workflow. Moved the existing final CTA above the FAQ so the homepage contains one FAQ immediately before the unchanged footer. Lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px passed, including section order, illustration loading, keyboard, pointer and mobile touch interactions, independent panels, animation, reduced motion, shared Services FAQ and footer anchor. No overflow or runtime/console errors.
- [x] Final CTA removed from all public pages at the owner's request, and the unused shared component deleted. Page-specific pickup and category navigation remains available.
- [x] Footer (forest-green responsive four-area layout, existing EcoCycle logo with improved contrast, original grove illustration, reorganized Quick Links and Our Services, contact section, current-year copyright and legal bar). Following owner feedback, reduced spacing and extended the forest as a full-footer background; measured 347 px at 1440 px and 681 px at 375 px, down from 530 and 871 px. Verified public contacts and social profile URLs may be supplied through the blank optional variables in `.env.example`; none are configured yet, so the existing contact notice is shown and social icons are omitted. Lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px passed. All 15 visible links and section destinations verified, including keyboard navigation, hover, reduced-motion logo, footer placement after FAQ and cross-page anchors. Optional contact/social validation tested with in-memory fixtures. No overflow or browser runtime/console errors.

Complete each section in its own local commit and pause for review. Resume Phase 3 only after the section review is complete and the owner requests it.
