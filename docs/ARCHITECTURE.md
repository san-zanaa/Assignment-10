# Architecture audit

## Notification integration

The Express backend stores notification documents in the existing MongoDB database's `notifications` collection (native collection API, consistent with current domain modules). Better Auth user IDs and request IDs are stored as ObjectId references when valid. Express mounts separate `/api/customer/notifications`, `/api/operator/notifications`, and `/api/admin/notifications` endpoints using the existing verified-role middleware; every query includes authenticated identity, role, and live/demo dataset scope. The frontend server actions obtain the current Better Auth JWT and select the role-specific API path from the server session.

Successful request mutations create notices after the guarded request write. Better Auth's user-create after-hook handles customer registration. Demo notices are upserted with `$setOnInsert`, a stable demo key, `isDemo: true`, and seeded account/request references. The client polls once per minute only while visible, and refreshes the short bell list while open. Live payment and pickup-instructions events await the corresponding backend write workflows.

## Demo data and current service boundaries

The sibling `assignment-10-server` repository hosts the Express API and the demo seed. Better Auth runs in Next.js. Both services use the same MongoDB database. Express uses Mongoose's connection and native collections with Zod validation. The seed calls Better Auth's Admin creation endpoint for accounts and uses a MongoDB transaction for catalog, pickup and payment documents.

Express reads `isDemo` from the authenticated account for Customer and Operator actions. Admin dashboard requests use a server-side cookie and an explicit dataset header. The default live filter includes legacy documents without a demo flag. Request ownership and assignment checks apply in both datasets. The public category API returns only active catalog fields with demo labels. Processing records are embedded in request categories.

Audited 2026-12-21 on `master`, based on the current working tree and initial commit `c0fe825`.

## Current repository

The repository contains a single Next.js App Router application at its root. No Express application, separate backend workspace, or backend package manifest exists in this checkout. Better Auth currently runs through a Next.js route handler. Whether an external backend repository exists is unverified.

| Location | Current responsibility |
| --- | --- |
| `app/page.tsx` | Starter homepage with a sample button and theme shortcut |
| `app/layout.tsx` | Root layout, Geist and Geist Mono fonts, theme provider |
| `app/globals.css` | Tailwind v4, neutral shadcn tokens, light/dark styles |
| `app/api/auth/[...all]/route.ts` | Better Auth GET and POST handler |
| `lib/auth.ts` | Better Auth server instance and native MongoDB adapter |
| `lib/auth-client.ts` | React auth client and sign-in/sign-up/session exports |
| `lib/utils.ts` | Shared class-name utility from `cn` |
| `components/ui/button.tsx` | Base UI button with CVA variants and focus styles |
| `components/theme-provider.tsx` | next-themes provider and keyboard theme toggle |
| `hooks/` | Empty directory scaffold |
| `public/assets/` | Existing untracked `hero.gif` and `logo.gif`; provenance and suitability unverified |

The only page route is `/`. The auth catch-all is the sole API route. There are no other public pages, dashboard layouts, role guards, models, middleware, business services, or tests. The README is the original shadcn starter guide. `CLAUDE.md` refers to `AGENTS.md`.

## Installed stack and configuration

| Area | Installed versions |
| --- | --- |
| Runtime | Node 24.18.0, npm 11.16.0 |
| Application | Next 16.5.1, React and React DOM 19.3.1, TypeScript 5.9.3 |
| Styling | Tailwind and Tailwind PostCSS 4.3.5, tw-animate-css 1.5.0 |
| Components | shadcn 4.24.1 (base-nova, RSC, TSX, neutral CSS variables), Base UI 1.10.0, CVA 0.7.1, cn 0.5.2, Lucide 1.94.0, next-themes 0.4.6 |
| Auth and database | Better Auth and Mongo adapter 1.7.31, MongoDB driver 7.10.1 |
| Quality | ESLint 10.17.0, eslint-config-next 16.5.1, Prettier 3.10.3, Tailwind Prettier plugin 0.8.1 |
| Types | Node 20.19.43, React 19.3.4, React DOM 19.3.0 |

`package-lock.json` resolves the installed direct dependencies; `npm.cmd ls --depth=0` passes. TypeScript uses strict mode, bundler resolution, no emit, and `@/*` aliases. ESLint uses Next's Core Web Vitals and TypeScript presets. PostCSS uses the Tailwind plugin. Prettier uses LF, no semicolons, double quotes and Tailwind class sorting. Next configuration is empty. Scripts are `dev`, `build`, `start`, `lint`, `typecheck` and `format` (writes files). No test script exists. Node runtime and Node type declarations have different major versions; review compatibility when adding server code.

## Authentication and environment findings

- `lib/auth.ts` creates one `MongoClient` with a hardcoded local URI and database name (`database`), then passes its database and client to the Mongo adapter. It does not read the environment's `MONGODB_URL` variable. Live connectivity, MongoDB topology, collection contents, and session behavior have not been verified.
- The local ignored `.env` declares `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `MONGODB_URL`. Only names were inspected. `.env.example` documents these names and planned configuration; `MONGODB_URI` from the specification is represented by the existing `MONGODB_URL` name to avoid a second URI setting.
- Better Auth has the database adapter configured but no explicit email/password enablement, Google provider, role field, active account policy, JWT integration, or seed command. The client constructs two instances and reads server-only `BETTER_AUTH_URL` for one; clarify the same-origin browser configuration and consolidate in Phase 3.
- The Next auth route is a plausible reusable entry point; actual sign-up, login and session requests need integration verification. No Express JWT verification, issuer/audience checks, resource ownership rules, or authorization tests exist.
- Keep Better Auth's native Mongo driver for its managed auth collections. Express and Mongoose are required for domain APIs and are not installed. React Hook Form, Zod, Recharts, Motion, Cloudinary, payment gateway and Gemini integrations are absent as direct dependencies. Add them in their relevant phases where needed.

## Planned architecture

Retain the existing Next.js frontend at the repository root. Introduce a separately runnable Express backend in Phase 3 with its own configuration and package scripts. The precise backend folder and deployment layout will be confirmed when implementing that phase. Use MongoDB/Mongoose for domain models and preserve Better Auth ownership of its user, account and session data. Select the supported JWT integration after checking the installed Better Auth version and official documentation in Phase 3.

```mermaid
flowchart LR
    B[Browser] --> N[Next.js UI and Better Auth handler]
    N --> A[(Better Auth MongoDB collections)]
    B -->|Bearer token| E[Express API]
    E -->|JWT and active-account verification| N
    E --> D[(MongoDB domain collections)]
    E --> P[One verified payment gateway]
    E --> C[Cloudinary]
    E --> G[Gemini]
```

The diagram is a target design. Token verification may use the auth issuer's published keys depending on the documented integration. Express will enforce signature, expiry, issuer/audience, active account, role and ownership in middleware and scoped database queries. The browser uses only public API configuration. Use consistent JSON responses, validated bodies/params/queries, stable pagination, safe errors and thin handlers backed by domain services.

### Domain model and invariants

- Exactly Customer (`/dashboard`), Operator (`/operator/dashboard`) and Admin (`/admin/dashboard`). Public registration creates Customer; Admin seed is a secure one-time command; Admin alone creates Operators. Users cannot change their own role.
- Proposed collections include categories, serviceAreas, collectionRequests, payments and notifications, with recycling processing embedded per request category line as a proposed single source of truth. Confirm indexes, numeric precision and schema design in the implementing phase.
- Request state follows `REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED`, with `REJECTED` and `CANCELLED` exceptions. Cancellation is limited to requested, approved or scheduled requests. Payment status is independently `UNPAID`, `PENDING`, `PAID` or `FAILED`.
- Each request snapshots category names and prices. Backend computes estimated kg × saved price and actual kg × saved price totals. Operators enter actual weights only. Protect historical category snapshots and prevent reassignment after collection begins.
- Recycling is paid-only. Each line requires recyclable plus non-recyclable weight to equal actual kg; processing is `PENDING` or `PROCESSED`. All lines must be processed before completion.
- Payment integration is deferred to Phase 7 pending gateway account suitability. Choose exactly one gateway. Verify amount and transaction server-to-server, protect retries using idempotency and conditional writes/transactions, and notify affected users.
- Customer queries scope by own user ID, Operator queries by assigned operator ID, and administrative APIs by authorized active Admin. Use indexes for those ownership fields, request number, date, status and transaction ID. Aggregate verified records for analytics.

## Operational risks and dependencies

Immediate baseline risks are external Google Fonts downloads during Next builds, local MongoDB URI hardcoding, and incomplete auth configuration. Phase 1 should establish reliable font loading and UI baseline. Phase 3 must resolve MongoDB connection and configuration, auth integration and authorization tests. Future work requires MongoDB access and a suitable topology for atomic operations, a payment sandbox account, Cloudinary and Gemini credentials, and Google OAuth credentials only if supplied. Contact information, social accounts, service areas, categories and real impact statistics must be supplied or derived from records. Asset source/license and the user's hero reference should be reviewed before public design implementation; inspect live reference sites in Phase 2.

## Phase 1 frontend foundation

The inventory above records the original audit. The frontend now has a public route group at `app/(public)/` with its own layout. The existing `/` starter is its initial child. `app/layout.tsx` provides Manrope, global tokens and next-themes for all surfaces. Root loading, error and not-found files use shared states. The root auth handler and existing auth configuration are unchanged from the audit.

| Location | Responsibility |
| --- | --- |
| `app/globals.css` | Raw nature palette, semantic light/dark tokens, Tailwind mappings, typography, focus, reduced motion, and layout utilities |
| `app/fonts/` | Self-hosted Manrope variable font (weights 200–800) and SIL OFL 1.1 license |
| `components/layout/` | Shared brand, typed navigation links, public navbar/footer/shell, reusable dashboard shell |
| `components/ui/` | Button variants, Field, Input, Select, Textarea, Card, Badge, Alert, Dialog, Table, Skeleton and UI states |

Use `page-container` for a fluid padded container capped at 80rem, `section-spacing` for responsive vertical sections, `text-display` for hero-scale text, `text-label` for form labels and compact headings, and `text-caption` for supporting text. Tailwind's existing mobile-first breakpoints are 640, 768, 1024, 1280 and 1536 px; public navigation switches to its desktop mode at 1024 px. The dashboard shell uses a stacked layout on smaller screens and a sidebar at 1024 px. Dashboard role layouts will mount it when protected routes exist.

Use semantic colors (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`) for surfaces and controls and raw nature tokens for artwork. Use text in badges/alerts to explain status. Use Lucide icons consistently and give icon-only interactive controls accessible names. `Field` supplies its render callback with the input ID, required flag, `aria-invalid` and `aria-describedby`; spread these on the control. For dialogs, include `DialogTitle` and a description where appropriate. Give tables a caption or accessible name and use proper header scopes. Access states are display components; role guards and API authorization belong to Phase 3.

Manrope was downloaded from the official Google Fonts repository. The license accompanies the unchanged font binary. The font is built with `next/font/local`, which resolves the Phase 0 remote-font build risk. [Font source](https://github.com/google/fonts/tree/main/ofl/manrope)

## Phase 2 public marketing architecture

- `app/(public)/` contains home, about, services, waste categories, `[slug]` category details, informational legal pages, and account availability notices. Category detail paths use `generateStaticParams` and `notFound` for unknown entries. The account notices deliberately contain no authentication forms or booking actions.
- `components/marketing/` contains reusable section headings, page intros, hero, category listing, workflow, impact/coverage, FAQ and CTA. The category list is server-rendered through the adapter, with a Suspense skeleton, empty/error state and reload action. The hero pause control and the error reload are client components; FAQ is a client component using the existing Base UI accordion with independent panels, linked question buttons and reduced-motion-aware transitions. On the homepage, FAQ follows Service Areas and immediately precedes the footer; the CTA remains on supporting public pages.
- `lib/public-categories.ts` is the typed preview catalogue with active filtering, source metadata and slug lookup. No domain category API is present. Replace the adapter with validated active backend data once available; keep accepted material claims tied to confirmed records.
- `public/illustrations/hero-stationary.png` and `hero-truck-frame.png` are frame extracts of the supplied `public/assets/hero.gif` at its original 553 × 309 resolution. The GIF is preserved. CSS positions a masked portion of the truck frame over the static scene, clips the road to keep people stationary and unobscured, and applies a single transform animation. Reduced motion disables the animation and preserves a visible truck; pause/play only changes animation play state. High-resolution source artwork has not been supplied.
- Remaining SVGs in `public/illustrations/` are original project artwork created in Phase 2 with the project's nature palette. No third-party reference site assets are used. Category and workflow SVGs are decoration beside text; neighbourhood assets have descriptive alt text. All images are local. The existing `logo.gif` was inspected and preserved; the shared Phase 1 leaf mark remains the navigation brand.
- Service coverage and live impact statistics are unavailable until operational records exist. Mock categories are visibly identified as a preview. The existing Better Auth handler and backend scaffold remain untouched.
- The shared footer uses existing public routes, the EcoCycle brand and original local landscape decoration. Optional public contact details and HTTPS social profile URLs are read on the server from the `PUBLIC_CONTACT_*` and `PUBLIC_*_URL` variables documented in `.env.example`. Only supplied valid contact/profile values are rendered; the public site currently has no configured contact information or social profiles.

### Hero section review

The hero now uses `public/illustrations/hero-banner.webm`, a silent nine-second VP9 WebM rendered by compositing the existing stationary PNG and masked truck frame from the supplied hero GIF. Exactly one truck moves across the clipped road while the people and landscape stay fixed. Playback loops natively; the `HeroScene` client component manages mute, inline playback, pause/resume and the reduced-motion preference. `hero-banner-poster.webp` is a still from that same composition. The video is full-bleed on desktop; below 1024px the media layer is anchored at the bottom of the cream hero so the artwork stays intact. The original illustration source and its frame extracts remain available for future artwork updates. The 1106 × 618 encode uses the supplied 553 × 309 source; no new high-resolution original artwork was supplied.
The current hero uses the owner-supplied `public/assets/hero.png` (1672 × 941) with `next/image`, responsive sizing and preload. It replaces the earlier video presentation and its playback controls. The desktop media fills the hero while narrow screens preserve the full image aspect ratio below the copy.
