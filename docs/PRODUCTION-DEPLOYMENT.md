# EcoCycle production deployment preparation

This guide prepares the existing Next.js and Express services for deployment on **Vercel** (two projects, origins confirmed 2026-12-27). It does not perform deployment. Keep Stripe in test mode until the owner explicitly approves a separate live-payment change.

Variable-by-variable formats, cross-service matching rules, MongoDB validation, Resend configuration, and hosting-provider steps are documented in [`PRODUCTION-CONFIGURATION.md`](PRODUCTION-CONFIGURATION.md).

## Confirmed deployment origins (2026-12-27)

| Vercel project | Role | Origin |
| --- | --- | --- |
| `assignment-10-sa-c382` | Next.js frontend | `https://assignment-10-sa-c382.vercel.app` |
| `assignment-10-server-xi-indol` | Express backend | `https://assignment-10-server-xi-indol.vercel.app` |

Exact per-project variable mappings: [`PRODUCTION-CONFIGURATION.md` → Confirmed deployment origins and Section 7.1](PRODUCTION-CONFIGURATION.md). The origins were verified against the frontend validator, the full `build:production` path, and the backend `CLIENT_URL` production check. **Still pending owner-supplied values:** production MongoDB URI, rotated Resend keys, `BETTER_AUTH_SECRET`, Stripe test credentials, verified email sender, and Google OAuth credentials.

## Readiness status

**Redeployment is pending configuration.** Verify the Production variables in both Vercel projects, including the URI for the existing `waste` database and rotated email credentials. Review startup index creation before starting the API. Public launch also requires approved Privacy and Terms content and verified production connectivity and browser flows.

Environment templates now carry the confirmed origins; secrets remain placeholders:

- [`deployment/frontend.production.env.example`](deployment/frontend.production.env.example)
- [`deployment/backend.production.env.example`](deployment/backend.production.env.example)

Never put real secret values in these files. Add secrets to each Vercel project's Environment Variables. `.env*` files are ignored by Git; deployment artifacts must not contain local `.env`, `.env.local`, `.env.local-demo`, or backend `.env` files.

## Required configuration

Frontend service (Vercel project `assignment-10-sa-c382`):

- `PUBLIC_SITE_URL`: `https://assignment-10-sa-c382.vercel.app` (confirmed).
- `BETTER_AUTH_URL`: `https://assignment-10-sa-c382.vercel.app` (confirmed).
- `BETTER_AUTH_SECRET`: random secret of at least 32 characters. **Pending.**
- `MONGODB_URI` for the existing `waste` database. Leave `MONGODB_URL` unset.
- `JWT_ISSUER`: `https://assignment-10-sa-c382.vercel.app` (confirmed).
- `JWT_AUDIENCE`: `ecocycle-api` (confirmed).
- `NEXT_PUBLIC_API_URL`: `https://assignment-10-server-xi-indol.vercel.app` (confirm in Vercel). `API_URL` is optional; if set, it must match the same origin.
- `RESEND_API_KEY` and `AUTH_EMAIL_FROM`: required for verification and account recovery mail. **Pending.**
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: optional `pk_test_` value during preparation.
- Google OAuth values are optional; if used, register `https://assignment-10-sa-c382.vercel.app/api/auth/callback/google` with Google.

Express service (Vercel project `assignment-10-server-xi-indol`):

- `MONGODB_URI` with the identical value used by the frontend. Leave `MONGODB_URL` unset.
- `CLIENT_URL` and `FRONTEND_URL`: `https://assignment-10-sa-c382.vercel.app` (confirmed).
- `BETTER_AUTH_URL` and `JWT_ISSUER`: `https://assignment-10-sa-c382.vercel.app` (confirmed).
- `JWT_AUDIENCE`: `ecocycle-api` (confirmed).
- `BACKEND_URL`: `https://assignment-10-server-xi-indol.vercel.app` (confirmed) — Stripe return URLs.
- `STRIPE_MODE=test`, `STRIPE_SECRET_KEY=sk_test_…`, and the test webhook secret when payment testing is enabled. **Pending.**
- `RESEND_API_KEY` and `EMAIL_FROM` for backend transactional mail. **Pending.**
- `PORT` as provided by the host (Vercel manages it).

Do not set `DEMO_DATABASE_NAME`, demo passwords, or local-demo settings in production. Do not add server secrets under `NEXT_PUBLIC_*`. The frontend validator checks the public origins, database name, secret length, demo variables, JWT audience, and Stripe test-only configuration; it never connects to MongoDB or prints connection values.

## Deployment order

1. **Providers and domains are confirmed.** Vercel projects `assignment-10-sa-c382` (frontend) and `assignment-10-server-xi-indol` (API) serve the two origins above with platform-managed HTTPS. Keep HTTP→HTTPS redirect behavior at the platform default; do not enable HSTS manually until the origins are confirmed stable in use.
2. **Select the existing `waste` database.** In each project's Settings → Environment Variables → Production, set the server-only `MONGODB_URI` using the following format. Keep the provider's connection options and percent-encode reserved characters in credentials.

   ```text
   mongodb+srv://<username>:<encoded-password>@<cluster-host>/waste?retryWrites=true&w=majority
   ```

   Place `/waste` before `?`. An empty path triggers the guard. Check TLS, least-privilege access and network allowlisting. Leave all existing databases and collections intact.
3. **Configure secrets in the host.** Fill both templates into each Vercel project's Environment Variables (Section 7.1 of `PRODUCTION-CONFIGURATION.md` for the exact mapping). Use a fresh Better Auth secret. Keep admin provisioning variables out of the long-running service.
4. **Review startup writes before deploying Express.** The API attempts to create payment, webhook and email indexes on startup. If database changes are prohibited, stop before startup until those operations have been reviewed and authorized. After authorization, deploy Express first and check `GET /api/health` and `GET /api/ready` for HTTP 200.
5. **Build and deploy Next.js.** Use `npm ci` and `npm run build:production` (Vercel runs the equivalent build with the project's environment). The validator must pass before build. The current frontend rewrites `/api/backend/*` to the configured API origin; verify this from the deployed frontend.
6. **Preserve existing accounts.** Skip all seed scripts and keep `ADMIN_*` provisioning credentials out of both projects. Use existing authorized accounts for checks.
7. **Verify email.** Configure a verified sender domain with Resend. Trigger a verification email and password reset using a controlled test account, inspect delivery in Resend, and confirm the links return to the HTTPS app. A configured variable alone is not evidence of delivery.
8. **Verify Stripe test mode.** Configure a Stripe test webhook at `https://assignment-10-server-xi-indol.vercel.app/api/payments/stripe/webhook`, set its test signing secret, and exercise success, failure, cancellation, and duplicate webhook delivery. Verify each result from the server and database. Do not use live credentials or enable live payment.
9. **Run deployment checks.** Test Admin, Operator, Customer, invalid/wrong-role access, cookie persistence on HTTPS, cross-origin rejection, request workflows, payment test events, email recovery, sitemap/robots, and mobile/keyboarding. Confirm logs contain no tokens, cookies, passwords, full database URIs, or personal pickup details.

## MongoDB backup and restore

Use the MongoDB provider's automated encrypted snapshots and point-in-time recovery when available. Set retention and alerting before accepting real customer data. Keep backup credentials separate from the application account.

For a manual archive, run `mongodump` only with the production URI supplied through a protected shell environment or secret manager; do not paste the URI into shared terminals or chat. Store the archive encrypted outside the application host. Record its date, database name, and checksum without recording credentials.

Practice restore into a new, isolated scratch database first. Verify users, requests, payments, and indexes there. Never add `--drop` or restore over `test`, `ecocycle_local_demo`, or a live database without a separately approved recovery plan. No backup or restore was performed during this preparation.

## Current integration notes and blockers

- Express already exposes `/api/health` and Mongo-backed `/api/ready`; startup retries an initial Mongo failure, and SIGINT/SIGTERM closes the server and disconnects Mongoose.
- Express CORS is configured for one `CLIENT_URL`. Set the exact HTTPS frontend origin; do not use `*` with credentials.
- Better Auth shares MongoDB with Express. HTTPS and the final canonical origin are required for production secure-cookie behavior and OAuth callbacks.
- The customer-facing Privacy and Terms pages currently say full policies will be published later. Replace them with owner-approved legal content before public launch; this guide does not invent legal terms.
- Both Vercel projects and their origins are confirmed and validated; the MongoDB account/URI, Resend sender and rotated keys, Google OAuth callback, and uptime/error-monitoring account have not been supplied. No provider deployment has been performed.
- Index creation is partly handled by feature workflows and startup integration code. Verify all production indexes against a non-production clone and establish an explicit index migration/review process before load testing; this audit did not create production indexes.
- Payment test flows have automated backend coverage, but no production-domain Stripe webhook test was run.
- No real email delivery, production MongoDB connection, browser test against deployed HTTPS, backup restore, or uptime test was performed.

## Preparation commands

Run from the frontend repository:

```sh
npm ci
npm run validate:production
npm run build:production
```

Run from the backend repository:

```sh
npm ci
npm test
npm run check
```

Use only platform-injected production settings for these commands. With the confirmed origins the validator passes its origin checks; it still fails until the pending values (`BETTER_AUTH_SECRET`, production `MONGODB_URI`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM`) are supplied. Never run backend seed scripts as part of deploy or rollback.
