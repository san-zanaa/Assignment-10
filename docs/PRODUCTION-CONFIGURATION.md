# EcoCycle production configuration reference

This document explains every environment variable required for production, the
exact format each one must have, which service reads it, which values must match
across services, and where each value belongs in a hosting provider. It also
records the MongoDB URI validation rules, the Resend email requirements, and the
manual actions that remain before deployment.

**Confirmed production origins are recorded below** (supplied by the owner on
2026-12-27). Values that are still not supplied — MongoDB URI, Resend keys,
`BETTER_AUTH_SECRET`, Stripe and Google credentials — keep clearly marked
placeholders. Placeholders document format only; they are never evidence that a
production configuration works. Secrets belong in the hosting provider's secret
store, never in Git and never in this repository's `.env*` files.

## Confirmed deployment origins (2026-12-27)

| Role | Origin | Vercel project |
| --- | --- | --- |
| Frontend (site) | `https://assignment-10-sa-c382.vercel.app` | `assignment-10-sa-c382` |
| Backend API | `https://assignment-10-server-xi-indol.vercel.app` | `assignment-10-server-xi-indol` |

**Frontend Vercel project (`assignment-10-sa-c382`) — required mappings:**

| Variable | Value |
| --- | --- |
| `PUBLIC_SITE_URL` | `https://assignment-10-sa-c382.vercel.app` |
| `BETTER_AUTH_URL` | `https://assignment-10-sa-c382.vercel.app` |
| `JWT_ISSUER` | `https://assignment-10-sa-c382.vercel.app` |
| `JWT_AUDIENCE` | `ecocycle-api` |
| `API_URL` | `https://assignment-10-server-xi-indol.vercel.app` |
| `NEXT_PUBLIC_API_URL` | `https://assignment-10-server-xi-indol.vercel.app` |

**Backend Vercel project (`assignment-10-server-xi-indol`) — required mappings:**

| Variable | Value | Why the backend needs it |
| --- | --- | --- |
| `JWT_ISSUER` | `https://assignment-10-sa-c382.vercel.app` | Expected `iss` claim of tokens issued by the frontend |
| `JWT_AUDIENCE` | `ecocycle-api` | Expected `aud` claim |
| `CLIENT_URL` | `https://assignment-10-sa-c382.vercel.app` | Exact CORS origin; **required** in production (`security-config.js`) |
| `FRONTEND_URL` | `https://assignment-10-sa-c382.vercel.app` | Email links and Stripe success/cancel return URLs |
| `BETTER_AUTH_URL` | `https://assignment-10-sa-c382.vercel.app` | Base for `<frontend>/api/auth/jwks`, used to verify every token |
| `BACKEND_URL` | `https://assignment-10-server-xi-indol.vercel.app` | Stripe return URLs; falls back to `http://localhost:<PORT>` if unset |

These six backend variables are the **additional origin-related variables**
beyond the two the owner specified; without them, CORS rejects the frontend,
token verification cannot fetch the JWKS, and email/Stripe links point at
localhost.

**Verification performed with these exact origins (2026-12-27):**

- Frontend `npm run validate:production` (format run) → passed, no credentials or database contacted.
- Full frontend `npm run build:production` (validator + `next.config.ts` guard + `next build`) → passed.
- Backend `resolveClientOrigin("https://assignment-10-sa-c382.vercel.app", "production")` → accepted.

In those runs, still-pending values (`BETTER_AUTH_SECRET`, `MONGODB_URI`,
`RESEND_API_KEY`, `AUTH_EMAIL_FROM`) were clearly marked placeholders — they
prove format only and must be replaced with real owner-supplied values in the
host secret stores.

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
| **Exact format** | Absolute public HTTPS origin — confirmed value `https://assignment-10-sa-c382.vercel.app` illustrates the rule: scheme `https:`, host that is not `localhost` / `*.localhost` / `127.0.0.1` / `[::1]` / `::1` / `0.0.0.0`, no path other than `/`, no query, no fragment, no embedded credentials. A trailing slash is allowed. |
| **Must match** | Exactly the same origin as `BETTER_AUTH_URL`. The validator fails if they differ. |
| **Confirmed value** | `https://assignment-10-sa-c382.vercel.app` |
| **Where to configure** | Vercel project `assignment-10-sa-c382` → Settings → Environment Variables. Must be present **at build time** because sitemap, robots, and metadata are generated during `next build`, and `npm run build:production` runs the validator first. |

#### `JWT_ISSUER`

| Aspect | Detail |
| --- | --- |
| **Service** | Both services. The frontend **issues** tokens; the backend **verifies** them. |
| **Read by (frontend)** | `lib/auth.ts` — Better Auth `jwt` plugin sets the `iss` claim (EdDSA, 5-minute expiry). If unset it falls back to `BETTER_AUTH_URL`, but production validation requires it to be set explicitly. |
| **Read by (backend)** | `customer-dashboard.js` — `issuer = process.env.JWT_ISSUER || authUrl`, passed to `jwtVerify()` in the `requireRole` middleware used by every `/api/customer/*`, `/api/operator/*`, and `/api/admin/*` route. |
| **Exact format** | Same public HTTPS origin rules as `PUBLIC_SITE_URL` (the validator runs the identical check). |
| **Must match** | `JWT_ISSUER` (frontend) = `JWT_ISSUER` (backend) = origin of `BETTER_AUTH_URL` = origin of `PUBLIC_SITE_URL`. A mismatch makes every API call fail with `401 Invalid or expired token`. |
| **Confirmed value** | `https://assignment-10-sa-c382.vercel.app` (both projects) |
| **Where to configure** | Vercel projects `assignment-10-sa-c382` **and** `assignment-10-server-xi-indol`, with the same value. |

#### `JWT_AUDIENCE`

| Aspect | Detail |
| --- | --- |
| **Service** | Both services (issuer and verifier). |
| **Read by (frontend)** | `lib/auth.ts` — sets the `aud` claim; falls back to `ecocycle-api` when unset. |
| **Read by (backend)** | `customer-dashboard.js` — `audience = process.env.JWT_AUDIENCE \|\| 'ecocycle-api'`, enforced by `jwtVerify()`. |
| **Exact format** | The literal string `ecocycle-api`. The validator rejects any other value: `JWT_AUDIENCE must match the Express API configuration.` |
| **Must match** | Identical on both services. Do not invent a different audience; the backend contract and the validator both expect `ecocycle-api`. |
| **Confirmed value** | `ecocycle-api` (both projects) |
| **Where to configure** | Vercel projects `assignment-10-sa-c382` **and** `assignment-10-server-xi-indol`. |

#### `API_URL`

| Aspect | Detail |
| --- | --- |
| **Service** | Next.js frontend only (server side). The backend never reads it. |
| **Read by** | `lib/api-base.ts` `apiBaseUrl()` — used by server components and server code to call Express directly. In production, a missing or invalid value throws a safe configuration error at request time. |
| **Exact format** | Same public HTTPS origin rules as `PUBLIC_SITE_URL` (validator enforces). No path, query, fragment, or credentials. |
| **Must match** | Exactly the same origin as `NEXT_PUBLIC_API_URL`. The validator fails if they differ. |
| **Confirmed value** | `https://assignment-10-server-xi-indol.vercel.app` |
| **Where to configure** | Vercel project `assignment-10-sa-c382` → Settings → Environment Variables. Must be present **at build time** (`build:production` validates it). |

`NEXT_PUBLIC_API_URL` (the companion variable) is used by `proxy.ts` to rewrite
`/api/backend/*` → `<API origin>/api/*`, by browser-side fetches, and it is
**inlined into the client JavaScript bundle at build time**. Changing it later
requires a rebuild, not just a restart. Both values must be the deployed Express
HTTPS origin: `https://assignment-10-server-xi-indol.vercel.app` (confirmed
2026-12-27).

### 2.2 Full frontend variable list

Required by `npm run validate:production` (all must be non-empty):

| Variable | Format / rule |
| --- | --- |
| `BETTER_AUTH_SECRET` | At least 32 characters; random, unique to production. **PENDING — owner generates; never paste into chat or Git.** |
| `BETTER_AUTH_URL` | Confirmed: `https://assignment-10-sa-c382.vercel.app` (must equal `PUBLIC_SITE_URL` and `JWT_ISSUER`). |
| `PUBLIC_SITE_URL` | Confirmed: `https://assignment-10-sa-c382.vercel.app` (see above). |
| `JWT_ISSUER` | Confirmed: `https://assignment-10-sa-c382.vercel.app` (see above). |
| `JWT_AUDIENCE` | Confirmed: `ecocycle-api`. |
| `API_URL` | Confirmed: `https://assignment-10-server-xi-indol.vercel.app` (must equal `NEXT_PUBLIC_API_URL`). |
| `NEXT_PUBLIC_API_URL` | Confirmed: `https://assignment-10-server-xi-indol.vercel.app`; inlined at build time. |
| `MONGODB_URI` | Server-only connection URI for the existing `/waste` database (Section 4). Use the same value in both projects. |
| `RESEND_API_KEY` | Server-side Resend key (Section 6). Never under `NEXT_PUBLIC_*`. **PENDING — rotation not yet done.** |
| `AUTH_EMAIL_FROM` | Verified sender, e.g. `EcoCycle <no-reply@<your-verified-domain>>`. **PENDING — sender domain not yet supplied.** |

Conditional / optional:

| Variable | Rule |
| --- | --- |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | If set, must start with `pk_test_` during preparation. |
| `STRIPE_MODE` | If set, must be `test`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; register `https://assignment-10-sa-c382.vercel.app/api/auth/callback/google` in Google Cloud first. |
| `CLOUDINARY_*`, `GEMINI_API_KEY` | Optional integrations; server-side only. |
| `PUBLIC_CONTACT_*`, `PUBLIC_FACEBOOK_URL`, … | Optional verified contact/social values only; never invent them. |

Rejected in production by the validator:

- `DEMO_DATABASE_NAME`, `DEMO_CUSTOMER_PASSWORD`, `DEMO_OPERATOR_PASSWORD`, `ADMIN_DEFAULT_DATASET` — local demo variables must be absent.
- Any `NEXT_PUBLIC_*` name matching `SECRET|TOKEN|PASSWORD|MONGODB|RESEND|PRIVATE_KEY|CLIENT_SECRET`.
- `NEXT_DIST_DIR` that is absolute, contains `..`, or overlaps `public` / `static`.

---

## 3. Backend (Express) environment variables

| Variable | Format / rule | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `production` | Activates the production database guard and HTTPS `CLIENT_URL` checks. |
| `PORT` | Platform-provided (default `5000`) | HTTP listen port. On Vercel the platform manages the listener; `app.listen()` entries are supported and the configured port is ignored. |
| `CLIENT_URL` | **Confirmed: `https://assignment-10-sa-c382.vercel.app`** (enforced by `security-config.js`) | Exact frontend origin for CORS; required in production. |
| `FRONTEND_URL` | **Confirmed: `https://assignment-10-sa-c382.vercel.app`** | Email links and Stripe return URLs (falls back to `CLIENT_URL`). |
| `BACKEND_URL` | **Confirmed: `https://assignment-10-server-xi-indol.vercel.app`** | Stripe success/cancel return URLs (falls back to `http://localhost:<PORT>` if unset — always set it in production). |
| `BETTER_AUTH_URL` | **Confirmed: `https://assignment-10-sa-c382.vercel.app`** | Base for the JWKS URL `<frontend>/api/auth/jwks` used to verify tokens. |
| `JWT_ISSUER` | **Confirmed: `https://assignment-10-sa-c382.vercel.app`** (same as frontend) | Expected `iss` claim. |
| `JWT_AUDIENCE` | **Confirmed: `ecocycle-api`** | Expected `aud` claim. |
| `MONGODB_URI` | **The same URI ending in `/waste` before any query string** as the frontend (Section 4). | Application database. |
| `RESEND_API_KEY` | Server-side Resend key (Section 6). **PENDING — rotation not yet done.** | Transactional notification email. |
| `EMAIL_FROM` | Verified sender address. **PENDING — sender domain not yet supplied.** | From header for backend email. |
| `STRIPE_MODE` | `test` | Test-only payments during preparation. |
| `STRIPE_SECRET_KEY` | `sk_test_…` only. **PENDING when payments are enabled.** | Stripe Checkout. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` test signing secret. **PENDING when payments are enabled.** | Webhook signature verification. |

`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_ROLE` are only for the
one-time admin provisioning command. They must never be part of the long-running
service environment.

Startup behavior worth knowing:

- `index.js` calls `resolveMongoUri()` before connecting. The production guard rejects missing, malformed and reserved database paths (Section 4.2) before MongoDB access.
- Missing `RESEND_API_KEY`/`EMAIL_FROM` only logs which variable names are missing — never their values.
- Database connection failures log `errorType` only; the URI is never logged.

---

## 4. MongoDB production configuration

### 4.1 Required URI format

Set `MONGODB_URI` in the **Production** scope of both Vercel projects. Leave
`MONGODB_URL` unset. Both services accept it as a fallback when `MONGODB_URI`
is blank. If both are populated, production requires identical values after
trimming. The validator, Better Auth and Express check the URI before use.
The frontend parser (`scripts/mongo-uri-validation.mjs`) and the backend guard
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
   `…/waste`. The segment must not contain `/`, `\`, or
   whitespace after decoding. An optional `?query` string is allowed; a `#`
   fragment is not.
5. The whole string must contain no whitespace.

Template (placeholders only):

```
mongodb+srv://<username>:<encoded-password>@<cluster-host>/waste?retryWrites=true&w=majority
mongodb://<username>:<encoded-password>@<host>:27017/waste?tls=true&authSource=admin
```

### 4.2 Production database name rules

The parsed database name (case-insensitive) must **not** be:

- `test` — also the implicit default when no path is given, which is why an
  explicit path is mandatory.
- `ecocycle_local_demo`, `ecocycle_demo`, `ecocycle_e2e`, `ecocycle_requests_test`
  or any of those names followed by an underscore and a suffix.

Use the existing `waste` database with a least-privilege user, TLS and provider
backups. Keep the provider's required query options. `authSource` selects the
authentication database. The path selects the application database.

### 4.3 Enforcement points

| Where | When | Behavior |
| --- | --- | --- |
| `scripts/validate-production-env.mjs` | `npm run validate:production`, `npm run build:production` | Parses without connecting. Fails the build with a generic message. |
| `production-database-guard.js` in `index.js` | Backend process start with `NODE_ENV=production` | Throws `Production MongoDB configuration must select a dedicated production database.` before `mongoose.connect`. |
| Local development / demo | Not applied | The guard returns `null` unless `NODE_ENV === 'production'`, so localhost work is unaffected. |

### 4.4 Diagnosing the production guard error

Both local `.env` files have an empty path in `MONGODB_URL` and no
`MONGODB_URI`. With production checks enabled, this reproduces the backend
error. The frontend validator reports:

```
Production configuration is invalid: MongoDB URI must use mongodb:// or mongodb+srv:// and include one database path segment.
```

This fails closed deliberately: with no path, a MongoDB driver would silently
default to the `test` database, which production rules forbid. The rejection is
therefore correct even though the rest of the URI may be valid.

Inspect the effective Production variable in the backend project first. The
same error covers malformed URLs and reserved names, so the error alone
cannot establish the deployed value. Replace the empty path with `/waste`
before the query in both projects. Leave local files and databases alone.

### 4.5 Credential-safety verification

- Validator and guard error messages contain no URI, host, username, password,
  or database name — verified by running the validator against the local `.env`
  (output above is the complete message).
- The backend logs connection failures as `errorType` only.
- No MongoDB connection was opened by any check in this phase.
- URL-encoded credentials, malformed escapes, multiple `@` signs, comma hosts
  under `mongodb+srv://`, missing paths, and extra path segments are covered by
  `scripts/mongo-uri-validation.test.mjs` and
  `production-database-guard.test.js`.

---

## 5. Public site and API URLs

| Variable | Service | Confirmed value | Constraint |
| --- | --- | --- | --- |
| `PUBLIC_SITE_URL` | Frontend | `https://assignment-10-sa-c382.vercel.app` | = `BETTER_AUTH_URL` |
| `BETTER_AUTH_URL` | Frontend + backend | `https://assignment-10-sa-c382.vercel.app` | = `PUBLIC_SITE_URL` = `JWT_ISSUER` |
| `JWT_ISSUER` | Frontend + backend | `https://assignment-10-sa-c382.vercel.app` | = `BETTER_AUTH_URL` |
| `API_URL` | Frontend (server) | `https://assignment-10-server-xi-indol.vercel.app` | = `NEXT_PUBLIC_API_URL` |
| `NEXT_PUBLIC_API_URL` | Frontend (browser + proxy) | `https://assignment-10-server-xi-indol.vercel.app` | = `API_URL` |
| `CLIENT_URL` / `FRONTEND_URL` | Backend | `https://assignment-10-sa-c382.vercel.app` | CORS origin; exact frontend origin |
| `BACKEND_URL` | Backend | `https://assignment-10-server-xi-indol.vercel.app` | Stripe return URLs |

Exactly two distinct origins exist in this deployment: the frontend origin
(`assignment-10-sa-c382.vercel.app`) and the API origin
(`assignment-10-server-xi-indol.vercel.app`). The equality rules above are all
satisfied by the confirmed values.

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

### 7.1 Vercel project mapping (confirmed 2026-12-27)

| Vercel project | Repository role | Origin | Where variables go |
| --- | --- | --- | --- |
| `assignment-10-sa-c382` | Next.js frontend | `https://assignment-10-sa-c382.vercel.app` | Project → Settings → Environment Variables (Production scope) |
| `assignment-10-server-xi-indol` | Express backend | `https://assignment-10-server-xi-indol.vercel.app` | Project → Settings → Environment Variables (Production scope) |

Frontend project (`assignment-10-sa-c382`) — set all of these:

```
PUBLIC_SITE_URL=https://assignment-10-sa-c382.vercel.app
BETTER_AUTH_URL=https://assignment-10-sa-c382.vercel.app
JWT_ISSUER=https://assignment-10-sa-c382.vercel.app
JWT_AUDIENCE=ecocycle-api
API_URL=https://assignment-10-server-xi-indol.vercel.app
NEXT_PUBLIC_API_URL=https://assignment-10-server-xi-indol.vercel.app
BETTER_AUTH_SECRET=<PENDING — owner-generated, ≥32 chars, never paste into chat>
MONGODB_URI=<PENDING — server-only URI with /waste before the query>
RESEND_API_KEY=<PENDING — post-rotation key>
AUTH_EMAIL_FROM=<PENDING — verified Resend sender>
```

Backend project (`assignment-10-server-xi-indol`) — set all of these:

```
JWT_ISSUER=https://assignment-10-sa-c382.vercel.app
JWT_AUDIENCE=ecocycle-api
CLIENT_URL=https://assignment-10-sa-c382.vercel.app
FRONTEND_URL=https://assignment-10-sa-c382.vercel.app
BETTER_AUTH_URL=https://assignment-10-sa-c382.vercel.app
BACKEND_URL=https://assignment-10-server-xi-indol.vercel.app
MONGODB_URI=<PENDING — same URI as the frontend project>
RESEND_API_KEY=<PENDING — post-rotation key>
EMAIL_FROM=<PENDING — verified Resend sender>
STRIPE_MODE=test
STRIPE_SECRET_KEY=<PENDING sk_test_ key when payments are enabled>
STRIPE_WEBHOOK_SECRET=<PENDING whsec_ test signing secret>
```

`PORT` is managed by Vercel; the backend's `app.listen()` entry is supported by
Vercel's Express runtime (the listener is captured per function instance).
Because Vercel runs stateless function instances:

- `express-rate-limit` counters are per instance — pickup-request limiting
  remains enabled but is best-effort across cold starts; move to an external
  store only if stricter global limits are required later.
- `/api/ready` reports readiness per instance and returns 503 until that
  instance has connected to MongoDB.
- `NEXT_PUBLIC_API_URL` is inlined at **build** time — changing it requires a
  new deployment, not just a variable update.

### 7.2 Provider-agnostic steps (placeholders only)

1. **Create two services**: one for the Next.js frontend, one for the Express
   backend. Record each service's public HTTPS origin.
2. **Frontend env store** — set every variable in Section 2.2 using
   `https://assignment-10-sa-c382.vercel.app` and
   `https://assignment-10-server-xi-indol.vercel.app` (Section 7.1). Values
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
6. **Review startup writes**. Express attempts to create payment, webhook and
   email indexes. Hold startup while database changes are prohibited.
   After authorization the backend start command is `npm ci && npm start`
   with `PORT` provided by the host.
7. **Order**: deploy Express first, verify `GET /api/health` and
   `GET /api/ready` (HTTP 200), then deploy the frontend and verify the
   `/api/backend/*` rewrite from the deployed site.
8. **Existing database**. Skip all seed and provisioning scripts.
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
naming `waste`). A passing placeholder run proves only that the format
and cross-variable matching rules behave as documented. It proves **nothing**
about real credentials, DNS, databases, email delivery, or hosting. The real
check must be run in the production build environment with owner-supplied
values.

Plain `npm run build` runs with `NODE_ENV=production` and therefore fails the
`next.config.ts` origin guard unless the four origins are public HTTPS values —
this is intentional. On the host, use `npm run build:production`, which runs the
validator first.

**Startup paths verified on 2026-12-27 (format-only, placeholders, no real
database contacted):**

- Backend: `NODE_ENV=production node index.js` with placeholder HTTPS origins
  and a placeholder URI pointing at a dead local port — the production database
  guard accepted the dedicated database name, `GET /api/health` returned 200,
  `GET /api/ready` returned 503 (correct with no reachable database), and the
  startup log contained only variable names, never values.
- Frontend: `next start` from the `build:production` artifact with placeholder
  HTTPS origins and MongoDB variables overridden to a dead placeholder —
  `/`, `/robots.txt`, and `/login` all returned 200.
- Validator hardening: `ADMIN_DEFAULT_DATASET` was added to the forbidden
  production variables (rejected with `Local demo variables cannot be present in
  production: ADMIN_DEFAULT_DATASET`), and a clean placeholder run still passes.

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

1. **Configure the confirmed origins in both Vercel projects** (Section 7.1).
   The values are confirmed and recorded, but entering them in each project's
   Environment Variables is a manual owner action. — **origins confirmed
   2026-12-27; Vercel entry still manual.**
2. **PENDING:** Set the same production `MONGODB_URI` with `/waste` in both projects.
3. **PENDING:** Revoke the exposed Resend API key in the Resend account and
   configure the replacement in the backend (and frontend) secret stores;
   restart/redeploy the affected services; confirm delivery manually.
4. Replace the Privacy and Terms pages with owner-approved legal text.
5. Configure the Stripe test webhook and signing secret, then exercise
   success/failure/cancellation/duplicate deliveries.
6. Review automatic index creation before starting Express against existing data.
7. Register the Google OAuth callback URI if Google login is enabled in
   production.

Deployment origins are no longer a blocker. **Production deployment remains
blocked until items 1–3 are completed with real values** (item 1 is now only
dashboard data entry), together with the legal text in item 4 before public
launch.
