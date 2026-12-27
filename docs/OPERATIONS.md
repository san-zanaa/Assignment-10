# EcoCycle operations and reliability runbook

This runbook covers safe monitoring and maintenance of the existing Next.js and Express services. It does not authorize production changes, restarts, data writes, or payment changes. See [Production deployment preparation](PRODUCTION-DEPLOYMENT.md) for setup and environment requirements.

## Current verified state

- Production health, uptime, CPU, memory, database latency, production logs, and backups are **not verified** from this workspace. No production hostname, monitoring provider, telemetry endpoint, or backup account is configured here.
- Express exposes `GET /api/health` for process health and `GET /api/ready` for MongoDB readiness. Readiness returns 503 when MongoDB is unavailable. These routes were source-inspected; no production request was sent.
- Express retries an initial MongoDB failure every five seconds and closes its HTTP server and Mongoose connection on SIGINT/SIGTERM. This was source-inspected, not tested in the production host.
- Backend logs use error categories for Mongo failures and avoid printing connection strings. Authentication logs include a correlation ID. No centralized log or error-monitoring sink is configured in this repository.
- Express error logs include method, route template, status, and error type, but do not currently include a request correlation ID. Cross-service trace correlation is therefore limited; add request IDs only as a separately tested change that trusts no client-supplied ID without validation.
- No backup schedule or restore was verified. No production database operation was run.

## Health and incident triage

1. Check the hosting provider's service state and deployment history. Do not restart or roll back production without the production owner’s approval.
2. Request `GET /api/health`, then `GET /api/ready` from the approved monitoring location. A healthy process with readiness 503 indicates a database connectivity/readiness issue, not an API process outage.
3. Compare alert times with deployment, provider, and database events. Preserve request IDs, route, status, error category, and timestamps. Redact authorization headers, cookies, request bodies, emails, phone numbers, addresses, payment payloads, and all secret values before sharing logs.
4. For authentication issues, inspect Better Auth status/category and MongoDB readiness. Do not disable role checks, rate limits, session verification, or email verification to restore access.
5. For payment issues, inspect the Stripe Dashboard event and the application’s recorded event outcome. Do not mark a payment paid manually. Retry only through the supported customer flow or signed webhook delivery.
6. For a database incident, use provider read-only metrics first. Do not run seed scripts, repairs, deletes, resets, or index changes against production during triage.
7. Record impact, timeline, evidence, approvals, mitigation, and follow-up actions in the incident record. Notify affected users only through the approved communication process.

## Alerting to configure

Choose an uptime provider and monitor both frontend `/` and backend `/api/ready` from outside the hosting network. Alert on sustained failures, not one transient sample. Add host metrics for CPU, memory, restart count, request latency, 5xx rate, and event-loop saturation. Add MongoDB alerts for availability, connection utilization, storage, CPU, replication lag, and slow queries. Route alerts to an owner with an escalation path.

Centralized error monitoring is not active. If selected, configure it in the host secret store, scrub request data before export, set retention and access policy, and verify a synthetic event before relying on it. Do not add user contact or pickup details to error tags.

## MongoDB backups and restore

1. Configure automated encrypted snapshots or point-in-time recovery with retention that matches the business recovery objectives. Use a separate backup principal and alert on backup failures.
2. Record the production database name, snapshot time, provider status, and retention metadata. Never record a connection URI or credential in an incident ticket.
3. At a planned maintenance window, restore a snapshot into a newly created isolated scratch database. Do not restore over the source database.
4. Verify record counts, representative account/request/payment links, required indexes, and application read behavior against the scratch copy.
5. Record the restore duration and validation results. A snapshot is not a verified backup until a restore drill succeeds.
6. Any production recovery or failover requires explicit owner approval and a reviewed change plan. Never use `--drop` or run a seed/reset command as a recovery shortcut.

No backup or restore procedure has been exercised in this environment.

## Safe workflow monitoring

Use a dedicated staging or disposable E2E database, approved test accounts, and Stripe test mode. Confirm registration/login, pickup estimate and request, assignment, collection, recorded weights, customer tracking, payment webhook idempotency, recycling totals, and notifications. Verify persisted state and ownership after each action. Do not create synthetic records in production without explicit approval. The repository E2E harness requires `E2E_MONGODB_URI` and creates a separate `ecocycle_e2e_*` database; it was not run in this audit because no approved test URI was configured.

## Dependency maintenance

The installed frontend uses Next.js 16.5.1 and the matching ESLint config 16.5.1. The Next.js maintainers list 16.5.2 as patched for advisories affecting versions through 16.5.1, including App Router cross-origin link prefetch XSS and several conditional high-severity issues: [Next.js security advisory](https://github.com/vercel/next.js/security/advisories/GHSA-v7pf-f7p7-pj9g), [Next.js security advisories](https://github.com/vercel/next.js/security/advisories).

The code audit did not find configured remote image patterns or streaming Next Route Handlers. `distDir` defaults to `.next`; any custom output directory must stay outside `public` and other statically served roots. The app validates post-auth return paths before using them. These observations reduce exposure to some advisory preconditions but do not replace patching.

Recommended next step: update `next` and `eslint-config-next` together to the current patched release, then rerun production build, typecheck, lint, and browser/API regression tests. No update was applied because the npm registry did not respond to the read-only package-version check. Do not run a blind forced audit fix.

Before routine updates, inspect the lockfile diff, release notes, and direct/transitive advisories; apply one compatible update set at a time; run `npm ci`, tests, typecheck, lint, and production build in staging; verify authentication, payment test webhooks, and role boundaries; then request owner approval for deployment.

## Routine maintenance checklist

- Daily: review uptime/readiness and provider alerts once monitoring is configured.
- Weekly: review 5xx/auth/payment failure rates, restart counts, DB utilization, failed email deliveries, and duplicate/idempotency signals.
- Monthly: check dependency advisories and available updates; inspect index and slow-query metrics; review access to logs and backup storage.
- Quarterly: restore a backup to an isolated database, review recovery objectives, rotate credentials through provider workflows, and rehearse the incident checklist.
- Before every release: use a staged environment, run regression checks, verify no secrets or environment files enter the artifact, and obtain explicit release approval.

## Rollback

Keep the prior known-good application artifact and deployment metadata. If a release causes errors, first preserve logs and compare health/readiness. Request owner approval before rollback. Roll back application artifacts through the hosting provider while keeping database schema/data untouched. If a release introduced an incompatible schema or index change, stop and use a separately approved forward-fix/recovery plan; never restore or drop production collections as an automatic rollback.
