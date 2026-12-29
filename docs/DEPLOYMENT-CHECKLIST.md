# EcoCycle deployment checklist

Status: **not ready for production** until the security findings and manual verification below are complete. Stripe remains in test mode and email verification is optional. This guide does not authorize deployment, seeding, or changes to provider settings.

The frontend repository has a Vercel build configuration. Earlier project documentation describes two Vercel projects; confirm their current ownership, domains, and backend host before use. Express can also run on a Node host using `npm start`. The frontend and backend use the same application database within each environment; use separate databases and credentials for production, preview, and development. Never copy production credentials into local testing.

## Environment variables

In the tables, P means production, V means an isolated preview, and D means development. For V and D use separate credentials, test data, and origins. A setting marked required in P may also be needed when preview runs the production build validator. Do not put secrets in source control, `NEXT_PUBLIC_*`, logs, or this file.

### Frontend: Vercel project

| Variable | Need and secrecy | Value, source, default and environments |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | Required; public | `<FRONTEND_HTTPS_ORIGIN>` from your chosen domain; no production default; P/V, and D for production-build checks. |
| `BETTER_AUTH_URL` | Required; public | The same frontend origin, serving Better Auth; no production default; P/V/D. |
| `BETTER_AUTH_SECRET` | Required; secret | Fresh high-entropy secret of at least 32 characters, generated and stored privately; no production default; distinct P/V/D values. |
| `MONGODB_URI` | Required; secret | `<ENVIRONMENT_MONGODB_URI>` from the database provider; selects the application database. `MONGODB_URL` is a legacy fallback; separate P/V/D credentials and databases. |
| `JWT_ISSUER` | Required by build; public | Same origin as `BETTER_AUTH_URL`, and equal on both services; runtime fallback is the auth origin; P/V/D. |
| `JWT_AUDIENCE` | Required by build; public | `ecocycle-api`, equal on both services; runtime default is `ecocycle-api`; P/V/D. |
| `API_URL` | Optional server-side override; public | `<BACKEND_HTTPS_ORIGIN>` for server-side calls; falls back to `NEXT_PUBLIC_API_URL`. If set in production it must be the same HTTPS origin; P/V/D. |
| `NEXT_PUBLIC_API_URL` | Required by build; public | Backend origin; embedded in browser builds and used server-side if `API_URL` is unset. No production default; P/V/D. |
| `RESEND_API_KEY` | Required by build; secret | Replacement auth-email provider key after rotation; no default; separate P/V/D values. |
| `AUTH_EMAIL_FROM` | Required by build; public sender | Verified auth-email sender from the email provider; no default; P/V/D. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional pair; secret is private | Google OAuth credentials with environment-specific callbacks; no default; P/V/D only if Google login is enabled. |
| `PUBLIC_CONTACT_EMAIL`, `PUBLIC_CONTACT_PHONE`, `PUBLIC_CONTACT_LOCATION` | Optional; public | Approved contact details from the owner; unset by default; appropriate P/V/D. |
| `PUBLIC_FACEBOOK_URL`, `PUBLIC_INSTAGRAM_URL`, `PUBLIC_LINKEDIN_URL`, `PUBLIC_YOUTUBE_URL` | Optional; public | Approved social profiles from the owner; unset by default; appropriate P/V/D. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional; public | Recognized by the validator but not used by the current checkout component. If supplied, use a Stripe test key only; unset by default; P/V/D. |
| `NEXT_DIST_DIR` | Optional; not secret | Build output location, default `.next`. Normally leave unset. A temporary isolated path can be used for a local build check. |

Email verification is optional, but the current production validator still requires `RESEND_API_KEY` and `AUTH_EMAIL_FROM`; password recovery also requires operational email.

### Backend: selected hosting provider

| Variable | Need and secrecy | Value, source, default and environments |
| --- | --- | --- |
| `NODE_ENV` | Required operationally; not secret | Set `production` on the production service to enable guards. Use production-mode guards for isolated preview deployments too; local development uses development mode. |
| `PORT` | Host-provided; not secret | Provider-assigned listening port; defaults to `5000` locally; P/V/D as required by host. |
| `MONGODB_URI` | Required; secret | Same environment's application database as the frontend; obtain from the provider. `MONGODB_URL` is a legacy fallback; separate P/V/D credentials and databases. |
| `CLIENT_URL` | Required in production; public | `<FRONTEND_HTTPS_ORIGIN>`, used as the CORS origin; local fallback exists; P/V/D. |
| `BETTER_AUTH_URL` | Required operationally; public | Frontend origin serving Better Auth and JWKS; falls back to `CLIENT_URL`; explicitly match frontend in P/V/D. |
| `JWT_ISSUER` | Required operationally; public | Same as frontend issuer; defaults to auth origin; explicitly set P/V/D. |
| `JWT_AUDIENCE` | Required operationally; public | `ecocycle-api`, matching frontend; defaults to `ecocycle-api`; P/V/D. |
| `STRIPE_MODE` | Optional; not secret | `test` only; defaults to `test`; P/V/D if checkout is used. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Required for test payments; secrets | Stripe **test** secret and webhook signing secret from the Stripe dashboard; no defaults; separate P/V/D configurations. |
| `FRONTEND_URL` | Optional; public | Stripe return and email-link origin; defaults to `CLIENT_URL`. In production, it must match `CLIENT_URL` as a valid HTTPS origin; prefer leaving it unset. |
| `BACKEND_URL` | Optional; public | Read by Stripe configuration, but current checkout return links use the frontend origin. A local fallback exists; no need to set it for current checkout behavior. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional for notification email; key is secret | Provider key and verified sender for backend notification email; no defaults; separate P/V/D. |

If both `MONGODB_URI` and `MONGODB_URL` are set in production, they must match. Prefer `MONGODB_URI` alone. The application rejects known demo/test database names in production, but does not prove provider-side TLS or permissions. Atlas requires TLS; independently verify network access and least-privilege users for the actual deployment.

### Do not use in production

- Local/demo controls: `DEMO_DATABASE_NAME`, `DEMO_CUSTOMER_PASSWORD`, `DEMO_OPERATOR_PASSWORD`, `ADMIN_DEFAULT_DATASET`, local-only `NODE_OPTIONS`, local URLs, and demo credentials.
- Test harness: `E2E_MONGODB_URI`, `E2E_BROWSER`, `E2E_OPERATOR_PASSWORD`.
- One-time seed controls: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `ADMIN_ROLE`. Keep out of long-running hosts; provisioning needs a separate approved procedure.
- `VERCEL` is supplied by the platform; `NEXT_TELEMETRY_DISABLED` is used by local scripts. Neither is an application secret to copy between environments.
- `CLIENT_URL`, `PORT`, `STRIPE_MODE`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `EMAIL_FROM` also appear in frontend local/demo tooling; configure their runtime backend uses on the backend host, not as frontend secrets.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `GEMINI_API_KEY` occur in the example file but have no identified active application integration; do not add them as required settings.

## Manual preparation and deployment order

1. Revoke and replace the exposed MongoDB and email-service credentials; verify the old credentials fail and review provider access logs.
2. Confirm the backend provider and frontend/backend HTTPS origins. Configure isolated production and preview databases, network access, least-privilege users, backups, and transaction-capable topology.
3. Configure backend variables in its provider's secret store. Configure frontend variables in the Vercel project, separately scoped to each environment. Do not deploy local environment files.
4. Review and authorize database index creation before the backend first connects. Deploy the backend only when deployment is explicitly authorized; check `/api/health`, `/api/ready`, and `/api/ready/payments`. The last endpoint is unavailable without test Stripe credentials, successful index initialization, and a compatible topology. A topology check does not establish transaction permissions.
5. When separately authorized, build/deploy the frontend and verify the API rewrite, HTTPS cookies, CSP and security headers, login/logout, cross-role denial, ownership, and auth recovery in a safe environment.
6. Configure the Stripe **test** webhook and run only synthetic sandbox scenarios after explicit authorization. Verify signed callbacks and retry handling without enabling live mode. Do not send real email during checks.
7. Complete the dependency advisory scan, isolated transaction/concurrency tests, restore drill, monitoring, and outstanding security remediation before declaring production ready.

The older deployment documents contain historical provider and origin claims; re-confirm them in the selected provider dashboard. In particular, treat any older statement that `BACKEND_URL` controls Stripe success/cancel redirects as superseded by this checklist.
