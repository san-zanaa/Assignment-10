# Demo consolidation into `waste`

The migration uses `ecocycle_local_demo` IDs for matching entities. It copies
only records marked as demo plus the two Admin users required by those records.
The local-demo Admin and 15 demo users retain their existing credential records;
the second Admin is included without a credential. Sessions, signing keys,
verification records, rate-limit records from source databases, and other
unmarked source data are excluded. Source databases are never modified.

| Source | Eligible records | Selection and duplicate handling |
| --- | --- | --- |
| `ecocycle_local_demo` | 16 users, 16 credentials, 6 categories, 6 service areas, 36 requests, 28 payments, 343 notifications | All selected as the canonical baseline. |
| `test` | 16 users, 6 categories, 4 service areas, 37 requests, 28 payments, 4 notifications | Adds 2 requests and 4 notifications. Matching users, categories, areas, 35 requests and 28 payments are deduplicated. The 25 existing paid request/payment versions are retained with canonical IDs, as explicitly authorized. |
| `ecocycle_demo_20261226_365bd0b5` | 16 users, 6 categories, 4 service areas, 35 requests, 28 payments, 339 notifications | Adds one Admin dependency and 91 notifications. Other matching entities and 248 matching notifications are deduplicated. |
| `waste-collect` | No records identified as demo | Two unmarked customers and their credentials are excluded. |

Destination totals immediately after migration: 17 users, 16 credentials, 6
categories, 6 service areas, 38 requests, 28 payments and 438 notifications.
Payments comprise 25 already marked `PAID`, one `PENDING`, one `FAILED`, and
one `UNPAID`. These are demo records; their stored timestamps and statuses do
not establish that a real gateway transaction occurred.

The migration matches users by email, categories and areas by normalized name,
requests by request number, payments by demo key/request number, and
notifications by mapped recipient, request and message. References are mapped
to the canonical IDs and checked before writing. The migration performs
insert-only upserts in a transaction, rejects differing destination documents,
and checks every inserted document on read-back. Repeating the operation was
verified before application sign-ins.

The original `waste` database was backed up as BSON with its collection and
index metadata under the ignored `.env.waste-backups` directory. The backup was
checked by checksum, BSON round trip, record counts and a second database read.
It contains sensitive database data and must not be committed or published.
Six original rate-limit records were subsequently pruned by Better Auth during
login checks; they were restored and their contents verified from the backup.
Better Auth may normally prune expired rate-limit records again on future
authentication requests.

Local standard and demo launch commands use `waste`. Restart any already
running frontend or backend to load the updated environment. The older isolated
demo configuration files remain in place for the existing seed tooling; do not
run those seed commands as part of this migration.

Production must be configured separately in its hosting provider. Set the
server-only MongoDB URI in both the Next.js and Express production environments
to the existing `waste` database, preserving the valid connection format and
authentication options. Set the frontend API origin and backend client origin
to the deployed services; align Better Auth URL, JWT issuer and audience. Set
`ADMIN_DEFAULT_DATASET=demo` on the frontend if demo records should be the
Admin's default view. Redeploy/restart both services and verify the deployed
login and dashboards. No production environment or deployment was accessed by
this migration.
