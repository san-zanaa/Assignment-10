# Stripe Checkout sandbox

## Design

Express owns Checkout creation, payment state, and Stripe signature verification. It uses the existing native MongoDB `payments` collection and Better Auth authorization. Checkout amount comes only from the saved request `finalFee`, converted to integer BDT minor units. A request is atomically claimed before a pending attempt is recorded, and Stripe Checkout creation uses an idempotency key.

Only an amount and currency matching signed Stripe test-mode webhook can change both the payment and pickup request to `PAID`. Browser return parameters only start status polling. Failed or expired attempts can be retried. Demo users and demo requests cannot initiate real gateway actions.

## Local setup

Keep `STRIPE_SECRET_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET=whsec_...` in the backend ignored `.env`. Keep only `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...` in frontend ignored `.env.local`. Set `STRIPE_MODE=test`, `FRONTEND_URL`, and `BACKEND_URL` in backend `.env`. For the isolated local demo, put the test keys in ignored `.env.local-demo`; the launcher passes them through while forcing test mode. The backend refuses live mode and any live secret key.

Run the Stripe CLI while Express is running:

```sh
stripe listen --forward-to http://localhost:5000/api/payments/stripe/webhook
```

Copy the CLI's `whsec_...` to backend `.env` and restart Express. The real sandbox payment flow requires both secret values and an accessible MongoDB deployment. No payment is marked paid if webhook configuration or verification is unavailable.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/customer/payments/checkout` | Create or reuse a Checkout Session for an owned payable request |
| GET | `/api/customer/payments/:paymentId` | Read owned Stripe attempt status and retry eligibility |
| POST | `/api/customer/payments/:paymentId/cancel` | Expire an owned open Checkout Session |
| POST | `/api/payments/stripe/webhook` | Verify raw-body Stripe signatures and apply idempotent events |

Automated tests cover amount calculation, ownership/demo scope, attempt retry, webhook signatures, amount mismatch, idempotency, and expiry. Real Stripe CLI/card verification remains an environment setup task.

## Sandbox verification status

The payment service is implemented, but this checkout does not have Stripe test
credentials or an isolated MongoDB test URI configured. Unit tests use an
in-memory database fixture and do not contact Stripe. Do not point these steps at
the normal application database.

The Stripe unit tests can be run without credentials or MongoDB:

```sh
node --test stripe-payments.test.js
npm test
```

The tests cover backend-derived amount and ownership checks, test-mode-only
configuration, signed and invalid-signature webhooks, duplicate delivery,
declined card attempts, cancellation, expiration and retry. They do not prove a
real hosted Checkout session or Stripe Dashboard delivery.

To verify the hosted sandbox journey manually:

1. Create or select a Stripe **sandbox** in the Dashboard. Use only its
   `sk_test_` secret key. Keep it in the backend's ignored `.env` as
   `STRIPE_SECRET_KEY`, with `STRIPE_MODE=test`.
2. Point both Better Auth and Express at a dedicated, disposable MongoDB test
   database. Do not use the normal or production database. Start both services.
3. Start `stripe listen --forward-to http://localhost:5000/api/payments/stripe/webhook`.
   Put the CLI's printed signing secret in backend `.env` as
   `STRIPE_WEBHOOK_SECRET`, then restart Express. Never expose either secret in
   browser variables, logs or source control.
4. Use a customer account and an owned request in `AWAITING_PAYMENT` with a
   backend-calculated `finalFee`. Start Checkout and confirm Stripe displays the
   same BDT amount. Complete once with `4242 4242 4242 4242` and a future date,
   any CVC and postal code. The payment and request should become `PAID` only
   after the signed webhook arrives.
5. For a decline, use `4000 0000 0000 0002`. Checkout should remain available for
   another card; the request must remain unpaid. Cancel a separate Checkout and
   verify that attempt becomes `FAILED`, the request remains
   `AWAITING_PAYMENT`, and retry is offered.
6. Replay the same delivered event from Stripe CLI or Dashboard. Confirm the
   request has one `PAID` transition and the payment history has one paid
   payment. Check Admin analytics against verified payment records only.
7. Send an invalid signature (or use the automated invalid-signature test) and
   confirm the endpoint returns 400 without changing payment/request state.
   Confirm another customer cannot create, read or cancel the first customer's
   payment.

For a publicly reachable sandbox deployment, add a **test-mode** webhook
endpoint for `/api/payments/stripe/webhook` in the Stripe Dashboard and subscribe
to `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `checkout.session.expired`, and
`payment_intent.payment_failed`. Store that endpoint's signing secret as
`STRIPE_WEBHOOK_SECRET`. Local development uses Stripe CLI instead of a
Dashboard endpoint.
