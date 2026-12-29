export function createContentSecurityPolicy({ nonce, apiOrigin, productionHttps, localDevelopment = false }) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(nonce)) {
    throw new Error("CSP nonce must be a base64 value.")
  }
  let parsedApiOrigin = "'self'"
  try {
    parsedApiOrigin = new URL(apiOrigin).origin
  } catch {
    // A malformed local API override must not take down every page request.
  }
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self' https://checkout.stripe.com",
    "frame-src https://checkout.stripe.com",
    `script-src 'self' 'nonce-${nonce}'${localDevelopment && !productionHttps ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${parsedApiOrigin}`,
    ...(productionHttps ? ["upgrade-insecure-requests"] : []),
  ].join("; ")
}
