# Changelog

## Deployment readiness fixes

- Exported the Express app from `index.js` as the default export so Vercel's Express runtime has an explicit function entry point, while `app.listen()` stays the local and long-running host entry.
- Separated startup index creation from the database connection loop. A payment or email index failure is now reported once with its error type instead of being logged as a connection failure and retried every five seconds until the next restart.
- Changed the backend `npm test` script from a seven-file list to `node --test`, so the documented pre-deploy gate runs all 27 test files and all 100 tests.
- Added `vercel.json` so the frontend project runs `npm run build:production` and therefore the production environment validator before every deploy, instead of a bare `next build`.
- Added a frontend `npm test` script for the CSP, dist directory and MongoDB URI validation unit tests, which previously had no npm entry point.
- Stopped `.gitignore` from ignoring `.env.example`, and removed two unused-variable ESLint warnings so `npm run lint` reports zero problems.
- Verified with `validate:production`, `next build`, lint, typecheck, 7 frontend unit tests, backend `check`, all 100 backend tests, `npm ci --dry-run` in both repositories, and a production `next start` smoke test in which every public page returned 200 and `/dashboard` redirected correctly.

## Role-based notification system

- Added recipient-scoped MongoDB notification history, unread-count, read-one, read-all, and delete APIs for Customer, Operator, and Admin accounts.
- Created event-driven notifications after successful registration and pickup lifecycle writes; seeded insert-only demo notifications with valid user and request references.
- Added role-specific dashboard notification pages, Navbar bell dropdown, read controls, related-request links, and visibility-aware 60-second polling.
- Verified endpoint ownership, role and demo isolation, pagination, unread count, mutations, and event generation through backend tests and the isolated workflow harness. Live gateway payment updates remain unavailable until a payment write endpoint exists.

## Connected workflow verification

- Created a repeatable workflow test against isolated MongoDB with real Better Auth logins and the production Next.js build.
- Recorded submission events for new pickups and restored the initial event for older histories. Guarded the assignment update against a concurrent status change.
- Displayed Admin-confirmed pickup times to customers, used Bangladesh time for scheduling defaults, and refreshed affected dashboard views after changes.
- Removed the call action for demo pickups and aligned Customer overview totals with the completed recycling records.
- Verified new pickups through awaiting payment and tested paid demo recycling separately. The gateway remains outstanding.

## Demo data

- Added a MongoDB seed with 10 customers, 5 operators, 6 categories, 4 service areas, 35 pickups, 28 simulated payments and 49 processed recycling lines.
- Connected the public catalog to Express and added record-level demo labels and a separate Admin view for sample data.
- Verified that rerunning the seed inserts zero documents and preserves pre-existing business records and credentials. Checked authenticated role pages, ownership, live revenue isolation and responsive layouts at 320, 768 and 1440 px.

## Database persistence and Admin API integration

- Corrected the optional date query contracts for Admin requests, customers, payments and recycling, and preserved active category/area fields in pickup queries and submission validation.
- Made the Express database connection retry after initial failure and load its own local configuration. Admin requests now report specific connection, authentication, validation and response errors. The dashboard overview uses actual analytics data.
- Verified every Admin page and endpoint against the configured services and tested real Customer and Operator creation, duplicate prevention, catalogue, area and pickup mutations, authentication boundaries, and database persistence across service restarts in an isolated MongoDB database. Existing records were preserved. Lint, TypeScript, build and all 65 backend tests passed.

## Public Navbar authentication state

- Public navigation now reads Better Auth's reactive session instead of always rendering guest links. Authenticated users see their name, initials, role-specific dashboard and profile links, and an accessible logout menu on desktop and mobile.
- Added pending and retry states, shared logout behavior and a session-expiry recheck. Live isolated MongoDB and Edge checks verified all three roles, refresh, client navigation without repeated session requests, logout, expired sessions, mobile layout and API authorization. Frontend lint, typecheck, production build and all 60 backend tests passed.

## Initial Admin account configuration

- Moved the Admin seed to the Express backend and documented its ignored local environment variables. The frontend command delegates to the same implementation.
- Repeated runs preserve existing Admin accounts and credentials; email conflicts and additional initial Admin creation are rejected. Better Auth handles password hashing for new accounts.
- Verified the configured Admin, the explicitly authorized one-time password reset, common login redirect and logout. Isolated seed creation, repeated execution and public signup role restrictions passed, along with frontend lint, typecheck, production build and all 60 backend tests.

## Role-based authentication and dashboard redirection

- Added authoritative role lookup for sign-in, dashboard access and JWT issuance. Customer registration remains customer-only; invalid or missing roles and inactive accounts are denied.
- Added role-specific Admin dashboard navigation, a one-time environment-configured Admin seed, and server-side checks for Admin-created operator accounts. Logout reports failures and redirects after session invalidation.
- Frontend lint, TypeScript, production build and all 60 backend tests passed.
- Live isolated MongoDB and Edge checks verified all role redirects, role-specific navigation, anonymous and cross-role denial, credential errors, signup restrictions, Admin seed and operator creation, refresh and logout revocation. Disposable databases were removed.

## Operator collection history

- Added `/operator/history`, linked from the Operator dashboard and navigation, with collected-through-completed request records, per-category estimated/actual/recycling weights, pickup details, search, filters, sorting, server pagination and clear filters.
- Added a private Operator history API scoped to the authenticated assignment. It uses the saved collection timestamp or the recorded COLLECTED event for older requests, places undated records last, and returns only operational fields. Existing request details support a read-only history view with status and processing timestamps.
- Frontend lint, typecheck, production build and all 58 backend tests passed. Verified the actual aggregation with read-only MongoDB literal fixtures, then authenticated Operator and Customer access, filters, paging, empty results, ownership, immutable completed records and responsive history/detail pages using the production build and an isolated MongoDB database. Edge checks passed at 320, 768 and 1440 px; the isolated database was removed.

## Operator recycling weight breakdown

- Added `/operator/recycling` for paid assigned pickups and completed recycling history, plus category breakdown forms in the existing request details. Forms show actual and estimated weights, remaining/overallocated weight, processing status and read-only saved breakdowns. Recent collection history and Admin pickup details display the recorded splits.
- Added a paid-request-only Operator endpoint using the embedded category records and shared integer-hundredth recycling validation. Each successful category save records the verified actor and processing timestamp. The final valid category completes the request atomically; partial, missing or invalid breakdowns cannot complete it. Payment status, actual weights and pricing are preserved.
- All 56 backend tests, frontend lint, typecheck and production build passed. Isolated browser tests at 320, 768 and 1440 px passed for exact decimal totals, missing actual weight, unpaid gating, duplicate clicks, retry, partial processing and completed read-only states. Payment gateway verification remains unimplemented and live paid MongoDB/browser integration was not available.

## Operator actual weight recording

- Added category-by-category actual weight entry to the existing pickup detail page, with estimated and actual weights, live weight differences, positive two-decimal validation, pending/error/success feedback and read-only saved weights. Assigned requests and Operator overview display the recorded weights.
- Added an Operator-only weight finalization endpoint for assigned unpaid `COLLECTED` requests. It preserves estimates and previously recorded weights, calculates the final fee from saved unit-price snapshots, and atomically records weights and the actor/timestamp transition to `AWAITING_PAYMENT`. Payment status remains separate. Admin and Customer views use existing fields.
- Frontend lint, typecheck and production build passed. Express syntax and all 54 backend tests passed. Isolated frontend browser tests at 320, 768 and 1440 px verified input validation, above/below estimates, duplicate prevention, retry and read-only saved weights. Live authenticated MongoDB/browser integration remains unverified.

## Operator collection status updates

- Strengthened the existing scheduled-to-collected confirmation with current and new status badges, duplicate-click protection, pending/success/error feedback, and recorded previous status in the request timeline.
- Updated the existing Express collection endpoint to perform one atomic status and audit-history update scoped to the verified Operator and scheduled status. Duplicate or invalid transitions return 409 and unassigned or missing requests return 404. Payment, assignment, pricing and customer fields remain protected. The current workflow has no unsuccessful-pickup transition.
- Revalidate Operator overview, assigned requests, schedule and detail plus Customer dashboard and request pages after success. All 52 backend tests, frontend lint, typecheck and production build passed. Isolated browser confirmation tests passed at 320 and 1440 px, including pending, duplicate clicks, error, retry and success. Live authenticated MongoDB/browser integration remains unverified.

## Operator customer and pickup details

- Refined the existing Operator request detail route with pickup contact and instructions, validated tap-to-call, a chronological status timeline, loading skeletons, access/error/empty states and return navigation to both Operator lists.
- Narrowed the existing Express detail projection and retained verified Operator ownership and Admin scheduling restrictions. Added an authorization and privacy regression test with signed tokens and isolated database fixtures.
- Frontend lint, typecheck and production build passed. Express syntax and all 51 backend tests passed. Fixture-based detail rendering and Edge layout checks passed at 320, 768 and 1440 px. Live authenticated database/browser integration remains unverified.

## Operator pickup schedule

- Added an Operator-only `/operator/schedule` with day, week and month views, previous/next and Today navigation, today highlighting, selected-day details and a filtered upcoming pickup list.
- Added scoped schedule overview counters and calendar/upcoming records through a read-only Express endpoint using Dhaka date boundaries. Schedule items link to existing Operator request details; Operators cannot change Admin-assigned dates or times.
- Passed frontend lint, typecheck and production build, plus backend syntax and schedule scope/date/filter tests. No live authenticated database/browser test was available.

## Operator assigned pickup requests

- Added `/operator/requests` and request details under `/operator/requests/[requestNumber]`, with operator-only page guards, responsive list/cards, customer contact and pickup information, status history, and a scheduled-pickup collection confirmation.
- Added Express request search, status/category/date filters, stable server pagination, assigned-only statistics and category options. Every list/detail query scopes by the authenticated operator; collection uses an atomic operator-and-scheduled-status update and records the collection timestamp in the request history.
- Admin assignment records `operator.assignedAt`. The collection action does not accept actual weights because no separate operator weight-recording workflow exists yet.
- Passed frontend lint, typecheck and production build; backend syntax checks and all 47 tests passed. Browser layout/flow testing against a live authenticated database was unavailable.

## Request waste pickup

- Added the three-step pickup request page with multiple waste categories, estimated kg and notes, contact and address details, preferred date/time, additional instructions, review and confirmation with the saved request number. Linked existing dashboard actions to the new route.
- Implemented `GET /api/customer/pickup-options` and `POST /api/customer/requests` on Express with verified customer access, catalogue selection validation, backend fee calculation and snapshots, `REQUESTED`/`UNPAID` status, and concurrent-safe idempotency. Requests appear in the existing customer overview.
- The live database has no active categories or service areas yet. Display an honest unavailable state until the catalogue is configured. No production fixture records were inserted.
- Passed lint, typecheck, frontend build, Express syntax, isolated MongoDB ownership/validation/pricing/idempotency tests and browser form/loading/error/confirmation checks at 320, 768 and 1440 px. The temporary database was removed.

## Customer dashboard overview

- Created a responsive customer workspace with a forest sidebar, mobile menu, account header, real request and payment metrics, quick actions, recent request details, paginated requests and payment history, recycling totals and session-backed profile.
- Added a read-only `GET /api/customer/dashboard` endpoint to the separate Express repository. Better Auth issues short-lived JWTs; Express verifies the key, issuer, audience, expiry, live session and customer role and scopes MongoDB queries to the authenticated user.
- Initial domain collections are empty, so the dashboard shows genuine empty states. Pickup booking is explicitly unavailable until its operational workflow is implemented; no fabricated records, payment or impact claims were added.
- Passed lint, typecheck, production build, Express syntax checks, isolated two-customer MongoDB tests, role and anonymous access denial, logout revocation, and Edge checks at 320, 768 and 1440 px including loading, empty, error, pagination and navigation behavior.

## Premium sign-in page

- Redesigned the sign-in page with a responsive illustrated forest panel, accessible form controls, password visibility and Remember Me. Reused the existing Better Auth email/password and session system.
- Require a valid backend session before selecting the role dashboard. Keep the server-side role gate, safe credential errors, loading feedback and field validation. Password recovery remains unavailable because no recovery service is configured.
- Lint, typecheck and production build passed. Live isolated MongoDB tests verified all three role redirects, incorrect credentials, anonymous and cross-role access denial, session persistence, logout and customer-only signup. Browser checks passed at 320, 768 and 1440 px. Test databases were removed.

## Public visual polish — 2026-12-22

- Added staggered scroll reveals, one gentle floating movement for category, benefit and workflow cards, hover elevation, and introductory page transitions. The shared motion observer handles dynamically loaded content and client navigation.
- Made public navigation sticky and refined small-screen grids, call-to-action layout, card spacing and illustration panels. Motion respects reduced-motion preferences, and content remains available without JavaScript.
- Lint, typecheck and production build passed. Browser checks at 320, 768 and 1440 px found no horizontal overflow on the nine public routes tested. Verified scroll-triggered animation, sticky navigation and reduced-motion behavior in Edge.

## Public website section review — Remove final CTA across pages

- Removed the standalone final CTA from About, Services, Waste Categories and individual waste-category pages, and deleted the unused shared component. Kept the page-specific pickup and category links.

## Public website section review — Full-footer forest backdrop

- Extended the forest illustration behind the entire footer, including its content and legal bar, and removed the dedicated illustration gap. Muted the artwork to maintain contrast against overlaid text. The desktop footer is now 347 px tall at 1440 px.
- Lint, typecheck, production build and eight responsive browser checks passed, including full-width and full-height background coverage, all 15 links, keyboard navigation and reduced-motion logo behavior.

## Public website section review — Compact footer

- Reduced footer spacing, illustration height and legal-bar padding while retaining its logo, navigation, contact notice and forest-green design. The two-column mobile layout now extends to 320 px.
- Before-and-after Edge measurements showed the footer height dropping from 530 to 383 px at 1440 px, 750 to 560 px at 768 px, 871 to 709 px at 375 px and 1115 to 735 px at 320 px. Lint, typecheck, production build and all eight responsive, link and interaction checks passed.

## Public website section review — Footer redesign

- Redesigned the shared footer with a forest-green background, existing EcoCycle logo, original grove illustration, responsive Brand, Quick Links, Our Services and Contact Information areas, and a separate legal and copyright bar. Preserved account and service-area navigation; linked every service and legal item to an existing route or section.
- Added optional blank public contact and social-profile variables to `.env.example`. Email and phone links are rendered from supplied valid values, and social links are rendered only for configured HTTPS profile URLs on their matching platforms. No contact information or social profiles are configured in the current project, so the contact notice remains and social icons are omitted.
- Passed lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px. Verified all 15 visible links and their destinations, logo and illustration loading, keyboard and hover behavior, reduced-motion logo and footer placement after FAQ. Optional contact/social validation passed with in-memory fixtures. No overflow or browser runtime/console errors.

## Public website section review — Homepage CTA removal

- Removed the final CTA from Home at the owner's request, leaving Service Areas, FAQ and Footer as the closing sequence. The shared CTA remains available on supporting public pages.
- Lint, typecheck, production build and Edge checks at 280–1440 px passed. Verified homepage section order, FAQ interactions and the supporting Services page's CTA.

## Public website section review — FAQ redesign

- Redesigned the FAQ with a soft mint background, warm-white accordion cards, a friendly original recycling conversation illustration and five accessible question buttons. The first question starts expanded and each panel can be opened or closed independently with a smooth, reduced-motion-aware transition.
- Preserved the existing FAQ topics and clarified saved category pricing, verified payment and material processing. Moved the existing final CTA directly above FAQ on Home, so one FAQ is the last content section before the unchanged footer. Services continues to use the shared FAQ.
- Passed lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px. Verified actual homepage order, image loading, accessible panel relationships, keyboard, pointer and mobile touch activation, animated expansion and collapse, reduced motion, footer anchor and no overflow or browser console/runtime errors.

## Public website section review — Service areas design revision

- Reworked the section after owner feedback with a centered heading and a continuous panoramic illustration above a compact, light coverage strip. Created an original local SVG of a neighbourhood collection route using the brand palette, with a central location marker, collection truck, houses and trees.
- Preserved the planned Bangladesh coverage, unpublished-coverage notice and collection journey link. Verified lint, typecheck, production build, illustration loading and responsive layout at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px, along with hover, reduced motion, keyboard navigation, shared Services section and footer anchor. No visible overflow or runtime exceptions.

## Public website section review — Service areas redesign

- Redesigned the section with a stronger headline and subtitle, a large framed illustration of a neighbourhood collection route, and a forest-green planned-coverage card with subtle botanical detail and lime accents. Stacked the coverage information first on narrow screens and added restrained map and CTA hover interactions that respect reduced-motion preferences.
- Retained the existing illustrative asset, honest unpublished-coverage notice, planned Bangladesh region, and collection journey link. Verified area records and a live service-area API are still pending the operational backend.
- Passed lint, typecheck, production build and Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px. Reviewed screenshots and verified responsive card order, illustration and button fit, hover, reduced motion, keyboard navigation, the shared Services section and footer anchor. No visible overflow or runtime exceptions.

## Public website section review — Service areas

- Preserved the approved service area design, neighbourhood illustration, coverage-pending notice and collection journey link. Prevented the single-column card from expanding beyond its padding, allowed the CTA label to wrap on very narrow screens, and kept the location icon at its original size.
- Passed lint, typecheck, production build and before-and-after Edge checks at 1440, 1280, 1024, 768, 640, 375, 320 and 280 px. Confirmed the normal desktop and mobile layouts match the baseline, and verified illustration fit, CTA keyboard navigation, the shared Services section and footer anchor without overflow or runtime exceptions.

## Public website section review — How it works

- Preserved the existing four illustrated steps, layout, colors and typography. Aligned the desktop descriptions when headings wrap and clarified preferred pickup time, per-category actual weighing and saved pricing, and recycling results after verified payment according to the planned collection workflow.
- Passed lint, typecheck, production build and before-and-after Edge checks at 1440, 1280, 1024, 768, 640, 375 and 320 px. Verified all illustrations, step order, description alignment, responsive columns, Home and Services sections, and the footer link to the workflow. No overflow or browser runtime exceptions.

## Public website section review — Why choose us

- Preserved the approved three-card layout and content. Aligned descriptions below wrapped headings, gave text slightly more horizontal room at narrower three-column breakpoints, and named the section with its heading for accessibility.
- Passed lint, typecheck, production build and before-and-after Edge checks at 1440, 1280, 1024, 768, 640, 375 and 320 px. Verified the Home and About section content, decorative icons, description alignment and no overflow or runtime exceptions. The section contains informational cards without interactive controls.

## Public website section review — Waste categories

- Refined the shared waste category section with a warm cream background, spacious original vector illustrations in mint panels, consistent card spacing, readable descriptions, aligned detail actions, and subtle reduced-motion-aware hover interactions.
- Preserved all six existing preview categories, details links, material examples on catalogue and services pages, and the existing loading, empty and error states. Optional BDT price per kg is displayed only when supplied by category data; no pricing was added to the preview catalogue.
- Passed lint, typecheck and production build. Production Edge checks at 1440, 768, 375 and 320 px verified responsive columns, all illustrations, aligned actions and no horizontal overflow. Reviewed screenshots, verified the catalogue and service category sections, all six detail routes, unknown-category 404, keyboard navigation, reduced-motion styles and no browser runtime exceptions.

## Public website section review — Hero image replacement

- Replaced the video banner with the supplied 1672 × 941 PNG, using responsive Next.js image optimization and preload. Removed video playback controls and matched the narrow-screen layout to the new image aspect ratio.
- Lint, typecheck, production build and the image optimization endpoint passed. Headless Chrome and Edge failed to start in the local environment; visual browser verification remains pending.

## Public website section review — Hero

- Converted the supplied hero artwork into a full-bleed silent looping WebM background, with the EcoCycle headline and collection/service CTAs over the left side. The scene and both people stay stationary while exactly one truck travels right to left.
- Preserved the original GIF and frame extracts. The video is encoded at 1106 × 618 from the available 553 × 309 scene, with a compact WebP poster; the source artwork's resolution still limits fine detail.
- Added native video playback, pause/resume and a reduced-motion static poster. Narrow layouts anchor the landscape below the text to keep the full artwork and both people visible.
- Passed lint, typecheck and production build. Production Edge checks at 375/768/1024/1440/1920 px verified no horizontal overflow, full desktop background coverage, intact narrow-screen composition, automatic playback and looping, pause/resume, reduced-motion poster and both CTA links. Reviewed the hero screenshots; no browser JavaScript errors.

## Public website section review — Navbar

- Adopted the EcoCycle brand in the shared brand mark and default page metadata. Used the supplied animated logo with a final-frame still for reduced-motion preferences.
- Centered public links on desktop, separated account actions and retained the accessible mobile navigation dialog. Future sections will be reviewed and committed individually.
- Passed lint, typecheck, production build, browser checks at 375/768/1024/1440 px, supplied logo loading, reduced-motion still, mobile menu focus and Escape behavior, and navigation to About.

## 2026-12-22 — Phase 2 — Public environmental website

- Replaced the starter with the illustrated public homepage and added About, Services, Waste Categories, individual category details, privacy and terms information, and Login/Register availability notices.
- Reused the supplied hero GIF artwork and separated its truck into one smooth, pausable right-to-left transform with a stationary reduced-motion presentation. Added original category, workflow and neighbourhood SVGs.
- Connected the shared navigation and footer, published the planned customer journey and accessible FAQ, and introduced a typed preview category adapter with loading, empty and error handling.
- The category catalogue, service coverage and booking availability are clearly described as previews; no fabricated metrics, testimonials or contact information are shown.
- Passed ESLint, strict TypeScript, production build, visual and responsive browser QA at 375/768/1440 px, image loading, one-truck animation and reduced motion, keyboard FAQ/menu interactions and internal link checks. Original hero source resolution is 553 × 309; live category/area data and account/pickup functionality remain future phases.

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
# 2026-12-25 — Service-area collection pricing

- Added an Admin per-area pricing coverage table for every active category, with explicit missing, draft, pending, approved, and deactivated states and draft/approve/deactivate actions.
- Stored explicit pricing status in the existing category primary-fee and embedded `collectionFees` architecture. No prices were copied or created for areas without an Admin-entered amount.
- Customer pickup details now list the approved materials and BDT/kg prices for the selected area; areas with partial coverage remain selectable and show only eligible priced materials.
- Added separately labeled Dhaka buyback market research references. Those market values do not populate or alter customer collection fees.
- Database audit found 59 active live service-area records, 44 selectable locations, 10 active live categories, and 10 approved collection fees, all attached to Mirpur. No approved rates exist for other areas; that data gap explains the customer message.
