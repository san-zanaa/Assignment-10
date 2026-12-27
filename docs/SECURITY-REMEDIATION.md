# Security remediation notes

## CSP

The Next.js proxy creates a fresh unpredictable nonce for every request, passes
the CSP through the request headers so Next.js can nonce its generated scripts,
and returns the matching policy to the browser. Script execution no longer uses
`'unsafe-inline'`. The proxy runs for application routes so nonce-based pages
are rendered per request; static build assets are excluded.

`style-src 'unsafe-inline'` remains because existing React `style` props produce
inline style attributes for progress indicators, charts, and animation delays.
Removing it would block those existing visual controls. This exception applies
to styles only; script execution remains nonce-gated.

## Credential rotation

The previously exposed Resend API key must be revoked in Resend and replaced in
the deployment secret store used by the backend. Update `RESEND_API_KEY` there,
then restart the service through the normal approved operational process. Also
rotate any other credentials previously exposed in the conversation. No
replacement values are generated or recorded here. Rotation is not verified by
this code change and remains an owner-operated task.
