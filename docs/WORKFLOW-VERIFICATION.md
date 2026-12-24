# End-to-end workflow verification

## Scope

I ran the production Next.js build and the sibling Express server with Better Auth and MongoDB. API assertions checked response codes, stored documents, ownership, totals and rendered content. Each run used a fresh, randomly named `ecocycle_e2e_*` database. The configured application database was read only. It contained 35 demo pickups and no live pickups at the time of inspection. All processed demo weights balanced. Test fixtures remain in their isolated databases.

## Results

| Journey | Result | Evidence |
| --- | --- | --- |
| Customer | Passed through awaiting payment | Registered, signed out, signed in, changed the display name, booked two materials, and checked My Requests, details and the dashboard. Replaying the booking returned its original ID. A different payload using the same key returned 409. |
| Admin | Passed | Created and edited categories and an area, toggled availability, managed account names and access, approved and rejected requests, reassigned and rescheduled a pickup. The new operator saw the assignment and the previous operator lost access. |
| Operator | Passed | Checked dashboard, schedule, contact information, address and instructions, updated the display name, confirmed collection and recorded actual weights. History showed the same request and weights. |
| Exceptions | Passed | Rejected a new request with a reason. Cancelled from requested, approved and scheduled states. A repeat cancellation kept one event. Cancellation after collection and reassignment after collection returned 409. |
| Payments | Read path passed | Customer history and Admin detail linked to the same payment, customer and request. The amount matched the final fee. Demo revenue matched the database sum of paid records with a verification date. Live reporting excluded all demo payments. |
| Recycling | Passed on a seeded paid pickup | An unbalanced split returned 400. The partially processed request stayed paid. Saving the remaining valid split completed it once. Both customer views, operator history and Admin records agreed. |
| Analytics | Passed | The new dataset contained five requests, one rejection, three cancellations, 6.25 kg collected and zero verified revenue. The demo dataset showed 25 completed pickups and 50 processed lines after completion, with monthly activity based on stored dates. |

## Browser results

Microsoft Edge at 390 px passed registration, login for all three roles, customer and operator name changes, empty-form validation, pickup submission, the My Requests link, Admin approval and assignment, demo collection, weight submission and cancellation. The test checked the resulting MongoDB state after each mutation.

An earlier browser run used an input setter on the address textarea. The harness now uses the control's native setter. A later operator sign-in timed out. The final run completed after adding HTTP status checks and a retry for rate limiting. The cause of that timeout remains unconfirmed.

Frontend lint, TypeScript and the production build passed. Lint reported two existing warnings in untracked authentication debug files. All 66 backend tests and the syntax check passed.

## Lifecycle and pricing

The new request progressed through `REQUESTED -> APPROVED -> SCHEDULED -> COLLECTED -> AWAITING_PAYMENT` with payment status `UNPAID`. The estimate was BDT 46.25. Renaming and repricing the first material left the original snapshot intact. Actual weights of 2.25 kg and 4 kg at the saved prices of BDT 12.50 and BDT 5 per kg yielded BDT 48.13 after rounding once. All three roles reported the same weights.

A different request, `ECO-DEMO-33`, started at `PAID` with one processed category. The operator saved the remaining split through Express. Both categories were processed and the sum of recyclable and non-recyclable hundredths matched the actual weight for each. The request then advanced to `COMPLETED`.

**Outstanding payment step.** The application has read-only payment APIs. No gateway session, callback or verification endpoint exists to advance the new request to `PAID`. The unpaid recycling attempt correctly returned 409. The paid segment was tested separately. Once the gateway is configured, repeat the journey with a sandbox payment, verify the amount server-side, replay the callback and check that the request completes only after valid recycling.

## Security and failures

- Unauthenticated, invalid-token, expired-session and revoked-session requests returned 401. Wrong-role API access and inactive accounts returned 403. Cross-account reads and mutations returned 404.
- Public signup could not grant Admin or Operator roles. The protected Admin endpoint denied role changes and unauthorized account creation. Customer-supplied owner, operator, total and demo fields were rejected. The operator could not supply prices, a final fee or a payment status.
- Real accounts could not book demo service areas or access demo requests. Admin assignment rejected an operator from the other dataset. Demo checkout returned 404. The test made no gateway calls.
- Missing records, invalid IDs, inactive catalog entries, invalid dates, incomplete weight submissions, empty lists, delayed responses, disconnected API requests and recovery were checked.
- Better Auth rate-limited rapid registration attempts with HTTP 429. The test now honors its retry interval. The rate limit remained enabled throughout testing.

## Integration fixes

- The booking writer omitted its first status event. Admin and Operator histories now include `REQUESTED`, including older pickups with a valid creation date. A concurrent assignment must still match the status observed before the write.
- Customer details omitted the confirmed schedule because the query projection and the UI only exposed the preferred slot. The confirmed date and time are now displayed separately. Scheduling defaults use Bangladesh time.
- Operator details exposed a phone action for demo records. Demo contacts now appear as text.
- The overview counted partially processed categories while the impact page required complete, balanced records. Both now use the same validated query. The backend suite also caught a circular import during this change. The shared ID and weight helpers now avoid that dependency.
- Pickup confirmation links to My Requests. Successful actions invalidate affected dashboard and detail paths.

## Reproduce

Run `npm run build` and `npm run test:e2e` in the frontend with `E2E_MONGODB_URI` set to a test replica set. Set `E2E_BROWSER` to an Edge or Chromium executable to include browser interactions. The Express repository must be a sibling directory named `assignment-10-server`. Run `node --test` and `npm run check` there for the backend checks.
