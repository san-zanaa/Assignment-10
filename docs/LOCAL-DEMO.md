# Isolated local demo database

The local demo runtime uses the existing application ports and the separate MongoDB database `ecocycle_local_demo`. It does not change either main `.env` file.

## Configure once

From the frontend project directory, run:

```powershell
npm run configure:local-demo
```

This creates the ignored `.env.local-demo` file. It copies the local Better Auth secret, the existing demo Admin/customer/operator credentials, and the MongoDB connection target with its database path changed to `ecocycle_local_demo`. Stripe mode is fixed to test. Provider keys start blank; if test Stripe or Resend credentials are configured in `.env.local-demo`, the launcher passes them to the relevant server. Stripe still rejects live secret keys.

## Initialize and seed

Stop the regular frontend/backend processes that occupy ports 3000 and 5000, then start the local demo runtime:

```powershell
npm run dev:local-demo
```

In a second terminal, create the Admin account and then seed demo records:

```powershell
npm run seed:local-demo:admin
npm run seed:local-demo
```

Both seed commands verify that the resolved database name is exactly `ecocycle_local_demo` before writing. The seed is idempotent. It uses demo keys and `isDemo: true`; payments use the demo provider and never Stripe. Recycling management counts category lines with actual collected weight, which should be exactly 56 for this dataset.

## Use and return to the regular database

Open `http://localhost:3000` and sign in with the Admin email and password stored in `.env.local-demo`. The Admin dashboard defaults to Demo scope. Payment Management, Recycling Management, Pickup Requests, Customers, and Operators use the same database. The Live scope contains no real data in this isolated database.

To return to the regular application, stop `npm run dev:local-demo`, then start the normal frontend and backend commands. The original backend `.env` and frontend `.env` remain unchanged.
