# EcoCycle

## Production deployment preparation

See [Production deployment preparation](docs/PRODUCTION-DEPLOYMENT.md) for the production environment templates, setup sequence, validation command, and deployment blockers. No live deployment or Stripe activation is authorized by that guide.

## Demo data

Run the Next.js app and the Express API in the sibling `assignment-10-server` repository with `npm run dev` in each directory. Both must use the same MongoDB replica set or Atlas database. The backend owns the seed and uses the existing Better Auth Admin. Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, the MongoDB connection and the trusted `BETTER_AUTH_URL` in the backend's ignored `.env`. Set two different random passwords of 16 to 128 characters in the backend's ignored `.env.demo` or `.env`.

```dotenv
DEMO_CUSTOMER_PASSWORD=
DEMO_OPERATOR_PASSWORD=
```

Run `npm run seed:demo` from either repository. The command only inserts missing demo records. It preserves previous edits, existing passwords and the Admin account. See the backend README for setup details.

- **Customer**. Sign in at `/login` with `demo.customer.01@ecocycle.test` using `DEMO_CUSTOMER_PASSWORD`. Accounts 01 through 10 are available.
- **Operator**. Use `demo.operator.01@ecocycle.test` and `DEMO_OPERATOR_PASSWORD`. Operators 01 through 04 are active. Operator 05 is inactive.
- **Admin**. Use your existing account. Select **View demo data** on `/admin/dashboard` to explore the demo dataset. Choose **Return to live data** to switch back. The selection lasts for the browser session.

The first Customer and Operator share a pickup with one material still awaiting recycling (`ECO-DEMO-33`). The demo dataset includes 35 pickups, 28 simulated payments and six months of activity. Use a custom date range in Analytics to see the full history. Dates reflect the first seed run.

A **DEMO** badge identifies sample records. Public category cards use the active database catalog and show demo prices when a live category is unavailable. Real bookings use live service areas and prices. Demo bookings, assignments, payment summaries and exports stay separate from live records. No payment gateway is called.

## Connected workflow checks

Install dependencies in both sibling repositories and run `npm run build` in the frontend. Set `E2E_MONGODB_URI` in the test process to a MongoDB replica set connection with permission to create a test database. For browser checks, also set `E2E_BROWSER` to the Edge or Chromium executable. Run `npm run test:e2e` from the frontend. The harness starts its own Next.js and Express processes, creates temporary credentials, and checks authentication, authorization, booking, collection, payment reads, recycling and reports. It uses a new `ecocycle_e2e_*` database per run and leaves those fixtures in place for inspection. The existing database is excluded.

See [Workflow verification](docs/WORKFLOW-VERIFICATION.md) for results and the payment limitation.

## Next.js setup

This is a Next.js template with shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
