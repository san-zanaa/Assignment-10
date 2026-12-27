# EcoCycle production configuration reference

This document explains every environment variable required for production, the
exact format each one must have, which service reads it, which values must match
across services, and where each value belongs in a hosting provider. It also
records the MongoDB URI validation rules, the Resend email requirements, and the
manual actions that remain before deployment.

**No real production values are recorded in this file.** Unknown values use
clearly marked placeholders such as `https://<your-production-domain>`. Placeholders
document format only; they are never evidence that a production configuration
works. Secrets belong in the hosting provider's secret/config store, never in
Git and never in this repository's `.env*` files.

Related documents:

- [`PRODUCTION-DEPLOYMENT.md`](PRODUCTION-DEPLOYMENT.md) — deployment order, backups, blockers.
- [`deployment/frontend.production.env.example`](deployment/frontend.production.env.example) — frontend template.
- [`deployment/backend.production.env.example`](deployment/backend.production.env.example) — backend template.
- [`SECURITY-REMEDIATION.md`](SECURITY-REMEDIATION.md) — CSP and credential rotation notes.

---

## 1. Configuration tiers

Three environments exist. They must not share values.

| Tier | Where configuration lives | Purpose | Rules |
| --- | --- | --- | --- |
| **Local development** | Frontend `.env` (git-ignored), backend `.env` (git-ignored) | `npm run dev` on localhost | Plain HTTP localhost origins are allowed. The production validator and the backend production database guard do not apply. |
| **Local demo** | `.env.local-demo` (git-ignored) plus `DEMO_DATABASE_NAME`, `DEMO_CUSTOMER_PASSWORD`, `DEMO_OPERATOR_PASSWORD` | Seeded demo data on localhost | Demo variables must **never** exist in production; `validate:production` fails if any are present. |
| **Production** | Hosting provider secret/config stores only | Deployed HTTPS services | `npm run validate:production` must pass before build. No `.env` file is deployed. No demo variables. No `NEXT_PUBLIC_*` secrets. |

The production validator (`scripts/validate-production-env.mjs`) reads the
process environment only. It never loads `.env` itself, never connects to
MongoDB, and never prints connection values.

---

## 2. Frontend (Next.js) environment variables

### 2.1 The four variables reported missing

These four are absent from the local `.env` and from every production template
value, so `validate:production` reports them as missing. Each is documented
below with its exact format and matching rules.

#### `PUBLIC_SITE_URL`

| Aspect | Detail |
| --- | --- |
| **Service** | Next.js frontend only. The Express backend never reads it. |
| **Read by** | `app/layout.tsx` (`metadataBase`), `app/sitemap.ts`, `app/robots.ts`, `next.config.ts` (production guard), `scripts/validate-production-env.mjs` |
| **Exact format** | Absolute public HTTPS origin: `https://<your-production-domain>` — scheme `https:`, host that is not `localhost` / `*.localhost` / `127.0.0.1` / `[::1]` / `::1` / `0.0.0.0`, no path other than `/`, no query, no fragment, no embedded credentials. A trailing slash is allowed (`https://<your-production-domain>/`). |
| **Must match** | Exactly the same origin as `BETTER_AUTH_URL`. The validator fails if they differ. |
| **Where to configure** | Frontend hosting provider env/config store. Must be present **at build time** because sitemap, robots, and metadata are generated during `next build`, and `npm run build:production` runs the validator first. |

#### `JWT_ISSUER`

| Aspect | Detail |
| --- | --- |
| **Service** | Both services. The frontend **issues** tokens; the backend **verifies** them. |
| **Read by (frontend)** | `lib/auth.ts` — Better Auth `jwt` plugin sets the `iss` claim (EdDSA, 5-minute expiry). If unset it falls back to `BETTER_AUTH_URL`, but production validation requires it to be set explicitly. |
| **Read by (backend)** | `customer-dashboard.js` — `issuer = process.env.JWT_ISSUER || authUrl`, passed to `jwtVerify()` in the `requireRole` middleware used by every `/api/customer/*`, `/api/operator/*`, and `/api/admin/*` route. |
| **Exact format** | Same public HTTPS origin rules as `PUBLIC_SITE_URL` (the validator runs the identical check). |
| **Must match** | `JWT_ISSUER` (frontend) = `JWT_ISSUER` (backend) = origin of `BETTER_AUTH_URL` = origin of `PUBLIC_SITE_URL`. A mismatch makes every API call fail with `401 Invalid or expired token`. |
| **Where to configure** | Frontend **and** backend hosting provider env stores, with the same value. |

#### `JWT_AUDIENCE`

| Aspect | Detail |
| --- | --- |
| **Service** | Both services (issuer and verifier). |
| **Read by (frontend)** | `lib/auth.ts` — sets the `aud` claim; falls back to `ecocycle-api` when unset. |
| **Read by (backend)** | `customer-dashboard.js` — `audience = process.env.JWT_AUDIENCE \|\| 'ecocycle-api'`, enforced by `jwtVerify()`. |
| **Exact format** | The literal string `ecocycle-api`. The validator rejects any other value: `JWT_AUDIENCE must match the Express API configuration.` |
| **Must match** | Identical on both services. Do not invent a different audience; the backend contract and the validator both expect `ecocycle-api`. |
| **Where to configure** | Frontend **and** backend hosting provider env stores. |

#### `API_URL`

| Aspect | Detail |
| --- | --- |
| **Service** | Next.js frontend only (server side). The backend never reads it. |
| **Read by** | `lib/api-base.ts` `apiBaseUrl()` — used by server components and server code to call Express directly. In production, a missing or invalid value throws a safe configuration error at request time. |
| **Exact format** | Same public HTTPS origin rules as `PUBLIC_SITE_URL` (validator enforces). No path, query, fragment, or credentials. Example placeholder: `https://<your-api-domain>`. |
| **Must match** | Exactly the same origin as `NEXT_PUBLIC_API_URL`. The validator fails if they differ. |
| **Where to configure** | Frontend hosting provider env store. Must be present **at build time** (`build:production` validates it). |

`NEXT_PUBLIC_API_URL` (the companion variable) is used by `proxy.ts` to rewrite
`/api/backend/*` → `<API origin>/api/*`, by browser-side fetches, and it is
**inlined into the client JavaScript bundle at build time**. Changing it later
requires a rebuild, not just a restart. Both values must be the deployed Express
HTTPS origin: `https://<your-api-domain>`.

### 2.2 Full frontend variable list

Required by `npm run validate:production` (all must be non-empty):

| Variable | Format / rule |
| --- | --- |
| `BETTER_AUTH_SECRET` | At least 32 characters; random, unique to production. |
| `BETTER_AUTH_URL` | Public HTTPS origin; must equal `PUBLIC_SITE_URL` and `JWT_ISSUER`. |
| `PUBLIC_SITE_URL` | Public HTTPS origin (see above). |
| `JWT_ISSUER` | Public HTTPS origin (see above). |
| `JWT_AUDIENCE` | Exactly `ecocycle-api`. |
| `API_URL` | Public HTTPS origin; must equal `NEXT_PUBLIC_API_URL`. |
| `NEXT_PUBLIC_API_URL` | Public HTTPS origin; inlined at build time. |
| `MONGODB_URI` **or** `MONGODB_URL` | Valid MongoDB URI with an explicit production database path (Section 4). If both are set, they must be byte-identical. |
| `RESEND_API_KEY` | Server-side Resend key (Section 6). Never under `NEXT_PUBLIC_*`. |
| `AUTH_EMAIL_FROM` | Verified sender, e.g. `EcoCycle <no-reply@<your-verified-domain>>`. |

Conditional / optional:

| Variable | Rule |
| --- | --- |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | If set, must start with `pk_test_` during preparation. |
| `STRIPE_MODE` | If set, must be `test`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; register `https://<your-production-domain>/api/auth/callback/google` in Google Cloud first. |
| `CLOUDINARY_*`, `GEMINI_API_KEY` | Optional integrations; server-side only. |
| `PUBLIC_CONTACT_*`, `PUBLIC_FACEBOOK_URL`, … | Optional verified contact/social values only; never invent them. |

Rejected in production by the validator:

- `DEMO_DATABASE_NAME`, `DEMO_CUSTOMER_PASSWORD`, `DEMO_OPERATOR_PASSWORD` — local demo variables must be absent.
- Any `NEXT_PUBLIC_*` name matching `SECRET|TOKEN|PASSWORD|MONGODB|RESEND|PRIVATE_KEY|CLIENT_SECRET`.
- `NEXT_DIST_DIR` that is absolute, contains `..`, or overlaps `public` / `static`.

---

## 3. Backend (Express) environment variables

| Variable | Format / rule | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `production` | Activates the production database guard and HTTPS `CLIENT_URL` checks. |
| `PORT` | Port provided by the host (default `5000`) | HTTP listen port. |
| `CLIENT_URL` | Public HTTPS origin in production (enforced by `security-config.js`) | Exact frontend origin for CORS; required in production. |
| `FRONTEND_URL` | Same frontend origin | Email links and Stripe return URLs (falls back to `CLIENT_URL`). |
| `BACKEND_URL` | `https://<your-api-domain>` | Stripe success/cancel return URLs (falls back to `http://localhost:<PORT>`). |
| `BETTER_AUTH_URL` | Frontend origin | Base for the JWKS URL `<frontend>/api/auth/jwks` used to verify tokens. |
| `JWT_ISSUER` | Same value as the frontend's `JWT_ISSUER` | Expected `iss` claim. |
| `JWT_AUDIENCE` | Exactly `ecocycle-api` | Expected `aud` claim. |
| `MONGODB_URI` or `MONGODB_URL` | **The same URI and database as the frontend** (Section 4) | Application database. |
| `RESEND_API_KEY` | Server-side Resend key (Section 6) | Transactional notification email. |
| `EMAIL_FROM` | Verified sender address | From header for backend email. |
| `STRIPE_MODE` | `test` | Test-only payments during preparation. |
| `STRIPE_SECRET_KEY` | `sk_test_…` only | Stripe Checkout. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` test signing secret | Webhook signature verification. |

`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_ROLE` are only for the
one-time admin provisioning command. They must never be part of the long-running
service environment.

Startup behavior worth knowing:

- `index.js` runs `assertProductionDatabaseConfiguration()` **before** connecting; in production a missing, `test`, `ecocycle_local_demo`, or `ecocycle_demo_*` database name throws a generic error and the process exits without contacting MongoDB.
- Missing `RESEND_API_KEY`/`EMAIL_FROM` only logs which variable names are missing — never their values.
- Database connection failures log `errorType` only; the URI is never logged.

---

## 4. MongoDB production configuration

### 4.1 Required URI format

Both services accept `MONGODB_URI` (preferred) or `MONGODB_URL`. The validator
(`scripts/mongo-uri-validation.mjs`) and the backend guard
(`production-database-guard.js`) apply identical fail-closed parsing:

1. Scheme must be `mongodb://` or `mongodb+srv://`.
2. Authority may contain credentials: `user` or `user:password` before a single
   `@`. Special characters inside credentials must be percent-encoded
   (`@` → `%40`, `:` → `%3A`, `/` → `%2F`, `%` → `%25`). Malformed escapes such
   as `%ZZ` are rejected. URL-encoded credentials are decoded only to validate
   them; they are never printed or logged.
3. Hosts are `host[:port]` entries separated by commas; no empty host entries.
   `mongodb+srv://` must contain exactly one host (no commas).
4. **Exactly one non-empty database path segment is required**:
   `…/<production-database-name>`. The segment must not contain `/`, `\`, or
   whitespace after decoding. An optional `?query` string is allowed; a `#`
   fragment is not.
5. The whole string must contain no whitespace.

Template (placeholders only):

```
<mongodb+srv-or-mongodb>://<username>:<password>@<cluster-host>/<production-database-name>?<options>
```

### 4.2 Production database name rules

The parsed database name (case-insensitive) must **not** be:

- `test` — also the implicit default when no path is given, which is why an
  explicit path is mandatory.
- `ecocycle_local_demo`
- any name starting with `ecocycle_demo_`

Production must use a dedicated database with a least-privilege user, TLS, and
provider backups.

### 4.3 Enforcement points

| Where | When | Behavior |
| --- | --- | --- |
| `scripts/validate-production-env.mjs` | `npm run validate:production`, `npm run build:production` | Parses without connecting. Fails the build with a generic message. |
| `production-database-guard.js` in `index.js` | Backend process start with `NODE_ENV=production` | Throws `Production MongoDB configuration must select a dedicated production database.` before `mongoose.connect`. |
| Local development / demo | Not applied | The guard returns `null` unless `NODE_ENV === 'production'`, so localhost work is unaffected. |

### 4.4 Root cause of the current local rejection

The `MONGODB_URL` currently in the local `.env` has an **empty database path**
(authority followed directly by `/?<options>`), so no database name is selected.
The parser therefore rejects it with:

```
Production configuration is invalid: MongoDB URI must use mongodb:// or mongodb+srv:// and include one database path segment.
```

This fails closed deliberately: with no path, a MongoDB driver would silently
default to the `test` database, which production rules forbid. The rejection is
therefore correct even though the rest of the URI may be valid.

**No value in `.env` was read into this report, printed, copied, or modified,
and no database connection was made.** The fix is an owner action: supply a
production URI that includes an explicit, dedicated database path (Section 4.1).
Local development continues to work unchanged because neither the validator nor
the backend guard runs outside production.

### 4.5 Credential-safety verification

- Validator and guard error messages contain no URI, host, username, password,
  or database name — verified by running the validator against the local `.env`
  (output above is the complete message).
- The backend logs connection failures as `errorType` only.
- No MongoDB connection was opened by any check in this phase.
- URL-encoded credentials, malformed escapes, multiple `@` signs, comma hosts
  under `mongodb+srv://`, missing paths, and extra path segments are covered by
  `scripts/mongo-uri-validation.test.mjs` and
  `production-database-guard.test.mjs` (all passing).

---

## 5. Public site and API URLs

| Variable | Service | Value placeholder | Constraint |
| --- | --- | --- | --- |
| `PUBLIC_SITE_URL` | Frontend | `https://<your-production-domain>` | = `BETTER_AUTH_URL` |
| `BETTER_AUTH_URL` | Frontend + backend | `https://<your-production-domain>` | = `PUBLIC_SITE_URL` = `JWT_ISSUER` |
| `JWT_ISSUER` | Frontend + backend | `https://<your-production-domain>` | = `BETTER_AUTH_URL` |
| `API_URL` | Frontend (server) | `https://<your-api-domain>` | = `NEXT_PUBLIC_API_URL` |
| `NEXT_PUBLIC_API_URL` | Frontend (browser + proxy) | `https://<your-api-domain>` | = `API_URL` |
| `CLIENT_URL` / `FRONTEND_URL` | Backend | `https://<your-production-domain>` | CORS origin; exact frontend origin |
| `BACKEND_URL` | Backend | `https://<your-api-domain>` | Stripe return URLs |

Only two distinct origins normally exist: the frontend origin and the API
origin. If both services are served under one domain, both placeholders collapse
to that single origin — the equality rules above still apply.

The backend also fetches `<BETTER_AUTH_URL>/api/auth/jwks` to verify tokens, so
the backend must be able to reach the frontend origin over HTTPS at runtime.

---

## 6. Resend email configuration

Two services send email, and **each reads its own copy of the key**:

| Service | Variables | Read by | Purpose |
| --- | --- | --- | --- |
| Express backend | `RESEND_API_KEY`, `EMAIL_FROM` | `email-notifications.js` (`emailEnvironment()`) | In-app event notification emails |
| Next.js frontend | `RESEND_API_KEY`, `AUTH_EMAIL_FROM` | `lib/auth-email.ts` (`sendAuthEmail()`) | Email verification and password-reset links |

Rules:

- The key is server-side only. It must never appear under `NEXT_PUBLIC_*`, in
  Git, or in client bundles.
- The sender address must be a domain verified in Resend.
- A configured variable is **not** proof of delivery; a controlled test send
  must be inspected in the Resend dashboard after deployment.

### Credential rotation status

The previously exposed Resend API key must be revoked manually by the account
owner. This phase only inspected variable requirements:

- Exact backend variable names: `RESEND_API_KEY` and `EMAIL_FROM`.
- Exact frontend variable names: `RESEND_API_KEY` and `AUTH_EMAIL_FROM`.
- Replacement key goes into the **backend** host's secret store and, if
  frontend transactional mail is enabled, the **frontend** host's secret store.
- **A restart or redeployment of the affected service is required** after the
  value changes: both services read `process.env` at process start, and a
  running process never sees a new secret-store value on its own. The backend's
  startup log (`Transactional email is not configured.`) reflects the state at
  start time and only clears after a restart with the new value.

**Rotation is not complete.** The owner confirmed on 2026-12-27 that the old
key has not yet been revoked. No key was read, printed, used, or generated
here. Completion must be confirmed manually by the owner in the Resend account.

---

## 7. Hosting provider configuration instructions

Provider-agnostic steps (placeholders only):

1. **Create two services**: one for the Next.js frontend, one for the Express
   backend. Record each service's public HTTPS origin.
2. **Frontend env store** — set every variable in Section 2.2 using
   `https://<your-production-domain>` and `https://<your-api-domain>`. Values
   marked build-time (`NEXT_PUBLIC_*`, `PUBLIC_SITE_URL`, `JWT_ISSUER`,
   `BETTER_AUTH_URL`, plus everything the validator requires) must be present in
   the build environment, because `npm run build:production` fails otherwise and
   `NEXT_PUBLIC_*` is inlined into the bundle.
3. **Backend env store** — set every variable in Section 3 using the same
   frontend origin, the same `JWT_ISSUER`/`JWT_AUDIENCE`, and the identical
   `MONGODB_URI`.
4. **Never deploy `.env` files.** Keep `.env`, `.env.local`, `.env.local-demo`,
   and the backend `.env` out of build artifacts and repositories.
5. **Build command (frontend)**: `npm ci && npm run build:production`, then
   `npm start` or the host's Next.js runtime.
6. **Start command (backend)**: `npm ci && npm start` with `PORT` provided by
   the host.
7. **Order**: deploy Express first, verify `GET /api/health` and
   `GET /api/ready` (HTTP 200), then deploy the frontend and verify the
   `/api/backend/*` rewrite from the deployed site.
8. **One-time admin provisioning**: run the backend `seed:admin` command as a
   temporary operator job with `ADMIN_*` values, then remove the job and its
   secrets. Never keep admin credentials in the service environment.
9. **Post-configuration checks**: run the production validator in the build
   environment, exercise a login on the deployed HTTPS origin, confirm the
   backend can fetch `<frontend>/api/auth/jwks`, send one test verification
   email, and confirm webhook/signature configuration for Stripe test mode.

---

## 8. Validation commands and what they prove

Run from the frontend repository:

```sh
npm run validate:production      # real process environment; must pass on the host
npm run build:production         # validator + next build
node --test scripts/*.test.mjs   # URI parser, dist-dir, and CSP policy tests
npm run typecheck
npm run lint
```

Run from the backend repository:

```sh
npm test                         # full unit suite (no database connections)
npm run check                    # syntax check of all entry points
node --test security-config.test.js production-database-guard.test.js customer-request-rate-limit.test.js
npm audit --audit-level=high
```

**Format-only placeholder check.** The validator's format rules can be
exercised with clearly marked placeholders (for example
`https://example.org`, `https://api.example.org`, and a placeholder MongoDB URI
naming `ecocycle_prod`). A passing placeholder run proves only that the format
and cross-variable matching rules behave as documented. It proves **nothing**
about real credentials, DNS, databases, email delivery, or hosting. The real
check must be run in the production build environment with owner-supplied
values.

Plain `npm run build` runs with `NODE_ENV=production` and therefore fails the
`next.config.ts` origin guard unless the four origins are public HTTPS values —
this is intentional. On the host, use `npm run build:production`, which runs the
validator first.

Current state of the local environment (after the 2026-12-27 configuration
pass): the local `.env` now carries localhost development values for all
required variables (`PUBLIC_SITE_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, `API_URL`
added; the rest were already present), so the "missing variables" report is
resolved. Running the validator against the local `.env` now stops at the first
production format rule — `PUBLIC_SITE_URL must be a public HTTPS origin without
a path or credentials` — because localhost is correctly rejected for
production. After that rule, the empty MongoDB database path
(Section 4.4) is the only further rejection. Both remaining rejections clear
only when real production values are supplied. Local development was verified
after the change: `next dev` serves `/`, `/robots.txt`, and `/sitemap.xml`
successfully with the new values (robots and sitemap now emit localhost URLs
locally, which they previously omitted).

---

## 9. Manual actions still required

1. Supply the production frontend origin (`https://<your-production-domain>`)
   and API origin (`https://<your-api-domain>`); configure them in both hosts'
   env stores.
2. Supply a production MongoDB URI with a dedicated database path that is not
   `test`, `ecocycle_local_demo`, or `ecocycle_demo_*`.
3. Revoke the exposed Resend API key in the Resend account and configure the
   replacement in the backend (and frontend) secret stores; restart/redeploy the
   affected services; confirm delivery manually.
4. Replace the Privacy and Terms pages with owner-approved legal text.
5. Configure the Stripe test webhook and signing secret, then exercise
   success/failure/cancellation/duplicate deliveries.
6. Run the one-time admin provisioning job, then remove it.
7. Register the Google OAuth callback URI if Google login is enabled in
   production.

Until items 1–3 are completed with real values, **production deployment remains
blocked**. No value in this document should be treated as a real production
setting.
