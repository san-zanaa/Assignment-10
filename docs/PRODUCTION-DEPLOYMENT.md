# EcoCycle production deployment preparation

This guide prepares the existing Next.js and Express services for deployment. It does not choose a hosting provider or domain and does not perform deployment. Keep Stripe in test mode until the owner explicitly approves a separate live-payment change.

Variable-by-variable formats, cross-service matching rules, MongoDB validation, Resend configuration, and hosting-provider steps are documented in [`PRODUCTION-CONFIGURATION.md`](PRODUCTION-CONFIGURATION.md).

## Readiness status

**Not ready to deploy yet.** The application has production build and service startup paths, database readiness checks, exact-origin CORS, safe error responses, and a one-time Admin provisioning script. A real deployment remains blocked until the owner supplies the domain and service credentials, the customer-facing privacy and terms pages are replaced with approved legal text, and production connectivity and browser tests pass.

Environment templates use placeholders only:

- [`deployment/frontend.production.env.example`](deployment/frontend.production.env.example)
- [`deployment/backend.production.env.example`](deployment/backend.production.env.example)

Never put real values in these files. Add values to each hosting provider's secret/config store. `.env*` files are ignored by Git; deployment artifacts must not contain local `.env`, `.env.local`, `.env.local-demo`, or backend `.env` files.

## Required configuration

Frontend service:

- `PUBLIC_SITE_URL`: final HTTPS site origin.
- `BETTER_AUTH_URL`: same canonical HTTPS origin.
- `BETTER_AUTH_SECRET`: random secret of at least 32 characters.
- `MONGODB_URI` (or `MONGODB_URL`): dedicated production database URI.
- `JWT_ISSUER`: same origin used by Better Auth and Express.
- `JWT_AUDIENCE`: `ecocycle-api`.
- `API_URL` and `NEXT_PUBLIC_API_URL`: reachable HTTPS Express origin; both must agree for the current validated setup.
- `RESEND_API_KEY` and `AUTH_EMAIL_FROM`: required for verification and account recovery mail.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: optional `pk_test_` value during preparation.
- Google OAuth values are optional; if used, register `https://<your-domain>/api/auth/callback/google` with Google.

Express service:

- `MONGODB_URI` (or `MONGODB_URL`): exactly the same production database as the frontend.
- `CLIENT_URL` and `FRONTEND_URL`: the exact frontend HTTPS origin.
- `BETTER_AUTH_URL` and `JWT_ISSUER`: the exact frontend HTTPS origin.
- `JWT_AUDIENCE`: `ecocycle-api`.
- `STRIPE_MODE=test`, `STRIPE_SECRET_KEY=sk_test_…`, and the test webhook secret when payment testing is enabled.
- `RESEND_API_KEY` and `EMAIL_FROM` for backend transactional mail.
- `PORT` as provided by the host.

Do not set `DEMO_DATABASE_NAME`, demo passwords, or local-demo settings in production. Do not add server secrets under `NEXT_PUBLIC_*`. The frontend validator checks the public origins, database name, secret length, demo variables, JWT audience, and Stripe test-only configuration; it never connects to MongoDB or prints connection values.

## Deployment order

1. **Choose providers and domains.** Decide the frontend and API hostnames. Configure DNS and HTTPS at the hosting edge. Redirect HTTP to HTTPS there. Do not enable HSTS until the HTTPS domain is stable.
2. **Create a production MongoDB database.** Use a separate database name, a dedicated least-privilege application user, TLS, network allowlisting, and provider backups. Do not reuse `test`, `ecocycle_local_demo`, or an `ecocycle_demo_*` database. Put the same URI in both services. Do not run any seed command as part of normal deployment.
3. **Configure secrets in the host.** Fill both templates in the provider secret store. Use a fresh Better Auth secret. Keep admin provisioning variables out of the long-running service.
4. **Deploy Express first.** Use `npm ci` and `npm start`. Configure its exact frontend CORS origin, HTTPS auth issuer, database, test Stripe configuration, and email provider. Check `GET /api/health` for process health and `GET /api/ready` for database readiness (readiness must return HTTP 200).
5. **Build and deploy Next.js.** Use `npm ci` and `npm run build:production`, then `npm start` or the selected host's Next.js runtime. The validator must pass before build. The current frontend rewrites `/api/backend/*` to the configured API origin; verify this from the deployed frontend.
6. **Provision the first Admin once.** After Next.js and Express can reach the same production database, run the existing backend `seed:admin` command as a one-time operator job with temporary `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_ROLE=ADMIN` settings. Do not make these values part of the service environment or source. Verify the account and remove the temporary job/secrets. This step has not been run.
7. **Verify email.** Configure a verified sender domain with Resend. Trigger a verification email and password reset using a controlled test account, inspect delivery in Resend, and confirm the links return to the HTTPS app. A configured variable alone is not evidence of delivery.
8. **Verify Stripe test mode.** Configure a Stripe test webhook at `https://<your-api-domain>/api/payments/stripe/webhook`, set its test signing secret, and exercise success, failure, cancellation, and duplicate webhook delivery. Verify each result from the server and database. Do not use live credentials or enable live payment.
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
- No production domain, hosting provider, MongoDB account, Resend sender, Google OAuth callback, or uptime/error-monitoring account has been supplied. No provider deployment manifests were added.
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
npm start
```

Use only platform-injected production settings for these commands. The production validator requires real configuration, so it is expected to fail until the owner supplies the values. Never run backend seed scripts as part of deploy or rollback.
