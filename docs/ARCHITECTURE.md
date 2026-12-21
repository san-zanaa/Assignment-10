# Architecture audit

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
