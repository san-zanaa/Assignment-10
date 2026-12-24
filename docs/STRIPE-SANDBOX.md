# Stripe Checkout sandbox

## Design

Express owns Checkout creation, payment state, and Stripe signature verification. It uses the existing native MongoDB `payments` collection and Better Auth authorization. Checkout amount comes only from the saved request `finalFee`, converted to integer BDT minor units. A request is atomically claimed before a pending attempt is recorded, and Stripe Checkout creation uses an idempotency key.

Only an amount and currency matching signed Stripe test-mode webhook can change both the payment and pickup request to `PAID`. Browser return parameters only start status polling. Failed or expired attempts can be retried. Demo users and demo requests cannot initiate real gateway actions.

## Local setup

Keep `STRIPE_SECRET_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET=whsec_...` in the backend ignored `.env`. Keep only `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...` in frontend ignored `.env.local`. Set `STRIPE_MODE=test`, `FRONTEND_URL`, and `BACKEND_URL` in backend `.env`. The backend refuses live mode and any live secret key.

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
