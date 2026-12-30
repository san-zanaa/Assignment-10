import { validateDistDir } from "./dist-dir-validation.mjs"
import { diagnoseMongoUri, parseMongoDatabaseName, resolveMongoUri } from "./mongo-uri-validation.mjs"

try {
  validateDistDir(process.env.NEXT_DIST_DIR || ".next")
} catch (error) {
  console.error(`Production build directory is invalid: ${error.message}`)
  process.exit(1)
}

const required = [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "JWT_ISSUER",
  "JWT_AUDIENCE",
  "NEXT_PUBLIC_API_URL",
  "PUBLIC_SITE_URL",
  "RESEND_API_KEY",
  "AUTH_EMAIL_FROM",
]

const missing = required.filter((key) => !process.env[key]?.trim())
if (!process.env.MONGODB_URI?.trim() && !process.env.MONGODB_URL?.trim()) {
  missing.push("MONGODB_URI or MONGODB_URL")
}
const localDemoVariables = [
  "DEMO_DATABASE_NAME",
  "DEMO_CUSTOMER_PASSWORD",
  "DEMO_OPERATOR_PASSWORD",
  "ADMIN_DEFAULT_DATASET",
]
const localDemoConfigured = localDemoVariables.filter((key) => process.env[key]?.trim())
if (localDemoConfigured.length) {
  console.error(
    `Local demo variables cannot be present in production: ${localDemoConfigured.join(", ")}`
  )
  process.exit(1)
}
if (missing.length) {
  console.error(`Production configuration is incomplete. Missing: ${missing.join(", ")}`)
  process.exit(1)
}

const secretLikePublicVariables = Object.keys(process.env).filter(
  (key) =>
    key.startsWith("NEXT_PUBLIC_") &&
    /(SECRET|TOKEN|PASSWORD|MONGODB|RESEND|PRIVATE_KEY|CLIENT_SECRET)/i.test(key)
)
if (secretLikePublicVariables.length) {
  console.error(
    `Secret-like variables cannot use NEXT_PUBLIC_: ${secretLikePublicVariables.join(", ")}`
  )
  process.exit(1)
}

function requirePublicHttpsOrigin(key) {
  let url
  try {
    url = new URL(process.env[key])
  } catch {
    throw new Error(`${key} must be an absolute HTTPS URL.`)
  }
  const host = url.hostname.toLowerCase()
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host === "::1" ||
    host === "0.0.0.0"
  ) {
    throw new Error(`${key} must be a public HTTPS origin without a path or credentials.`)
  }
  return url.origin
}

try {
  if (process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.")
  }
  const siteOrigin = requirePublicHttpsOrigin("PUBLIC_SITE_URL")
  const authOrigin = requirePublicHttpsOrigin("BETTER_AUTH_URL")
  const apiOrigin = requirePublicHttpsOrigin("NEXT_PUBLIC_API_URL")
  // apiBaseUrl() falls back to NEXT_PUBLIC_API_URL when API_URL is unset or empty.
  // A non-empty override must still be a valid origin matching the public URL.
  const serverApiOrigin = process.env.API_URL
    ? requirePublicHttpsOrigin("API_URL")
    : apiOrigin
  const jwtIssuer = requirePublicHttpsOrigin("JWT_ISSUER")
  if (siteOrigin !== authOrigin) {
    throw new Error("PUBLIC_SITE_URL and BETTER_AUTH_URL must use the same origin.")
  }
  if (apiOrigin !== serverApiOrigin) {
    throw new Error("API_URL and NEXT_PUBLIC_API_URL must use the same origin.")
  }
  if (process.env.JWT_AUDIENCE.trim() !== "ecocycle-api") {
    throw new Error("JWT_AUDIENCE must match the Express API configuration.")
  }
  const primary = process.env.MONGODB_URI?.trim()
  const fallback = process.env.MONGODB_URL?.trim()
  const selected = primary || fallback
  const database = selected ? parseMongoDatabaseName(selected) : null
  const mongoUriDiagnostic = diagnoseMongoUri(selected)

  console.log(JSON.stringify({
    MONGODB_URI_present: Boolean(primary),
    MONGODB_URL_present: Boolean(fallback),
    selectedVariable: primary ? "MONGODB_URI" : fallback ? "MONGODB_URL" : null,
    parsingSucceeded: database !== null,
    databaseEqualsWaste: database === "waste",
    databasePathLength: database === null ? null : database.length,
    parserChecks: mongoUriDiagnostic,
  }))

  resolveMongoUri(process.env, "production")
  const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
  if (stripeKey && !stripeKey.startsWith("pk_test_")) {
    throw new Error("Production preparation only permits a Stripe test publishable key.")
  }
  const stripeMode = process.env.STRIPE_MODE?.trim()
  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim()
  if ((stripeMode && stripeMode !== "test") || stripeSecret?.startsWith("sk_live_")) {
    throw new Error("Production preparation must keep Stripe in test mode.")
  }
  if (jwtIssuer !== authOrigin) {
    throw new Error("JWT_ISSUER and BETTER_AUTH_URL must use the same origin.")
  }
} catch (error) {
  console.error(`Production configuration is invalid: ${error.message}`)
  process.exit(1)
}

console.log("Production environment validation passed. No credentials or database were contacted.")
