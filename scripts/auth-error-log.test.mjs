import assert from "node:assert/strict"
import test from "node:test"
import { logAuthFailure, safeAuthLogStage } from "./auth-error-log.mjs"

test("auth failure logs redact reset paths and unknown untrusted stages", () => {
  const captured = []
  const logger = { error: (...args) => captured.push(args) }
  for (const stage of [
    "GET /api/auth/reset-password/synthetic-reset-value",
    "GET /api/auth/unknown/synthetic-reset-value",
    "GET /api/auth/reset-password/synthetic-reset-value?token=synthetic-reset-value",
  ]) {
    logAuthFailure({ requestId: "request-1", stage, errorCategory: "unexpected-auth-error", httpStatus: 500, databaseStatus: "disconnected" }, logger)
  }
  assert.equal(JSON.parse(captured[0][0].slice("Better Auth request failed ".length)).stage, "GET /api/auth/reset-password/[redacted]")
  assert.equal(JSON.parse(captured[1][0].slice("Better Auth request failed ".length)).stage, "unrecognized-auth-request")
  assert.doesNotMatch(JSON.stringify(captured), /synthetic-reset-value/)
})

test("auth failure logs keep known routes and operational metadata", () => {
  const captured = []
  logAuthFailure({ requestId: "request-2", stage: "POST /api/auth/sign-in/email", errorCategory: "mongo-network", httpStatus: 503, databaseStatus: "disconnected" }, { error: (...args) => captured.push(args) })
  assert.deepEqual(JSON.parse(captured[0][0].slice("Better Auth request failed ".length)), { requestId: "request-2", stage: "POST /api/auth/sign-in/email", errorCategory: "mongo-network", httpStatus: 503, databaseStatus: "disconnected" })
  assert.equal(safeAuthLogStage(undefined), "unrecognized-auth-request")
})
