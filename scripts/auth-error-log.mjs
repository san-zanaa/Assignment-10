const knownStages = new Set([
  "POST /api/auth/sign-in/email",
  "POST /api/auth/sign-up/email",
  "POST /api/auth/sign-out",
  "POST /api/auth/send-verification-email",
  "POST /api/auth/request-password-reset",
  "POST /api/auth/reset-password",
  "POST /api/auth/change-password",
  "POST /api/auth/change-email",
  "GET /api/auth/verify-email",
  "GET /api/auth/get-session",
  "GET /api/auth/token",
  "GET /api/auth/jwks",
])

export function safeAuthLogStage(stage) {
  if (knownStages.has(stage)) return stage
  if (typeof stage === "string" && stage.startsWith("GET /api/auth/reset-password/")) {
    return "GET /api/auth/reset-password/[redacted]"
  }
  return "unrecognized-auth-request"
}

export function logAuthFailure({ requestId, stage, errorCategory, httpStatus, databaseStatus }, logger = console) {
  logger.error("Better Auth request failed " + JSON.stringify({
    requestId,
    stage: safeAuthLogStage(stage),
    errorCategory,
    httpStatus,
    databaseStatus,
  }))
}
