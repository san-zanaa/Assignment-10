import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import test from "node:test"

function validate(overrides = {}) {
  const env = {
    NODE_ENV: "production",
    SystemRoot: process.env.SystemRoot,
    BETTER_AUTH_SECRET: "fixture-secret-".repeat(4),
    BETTER_AUTH_URL: "https://frontend.example.test",
    PUBLIC_SITE_URL: "https://frontend.example.test",
    JWT_ISSUER: "https://frontend.example.test",
    JWT_AUDIENCE: "ecocycle-api",
    NEXT_PUBLIC_API_URL: "https://backend.example.test",
    MONGODB_URI: ["mongodb:", "", "db.example.test", "production_fixture"].join("/"),
    RESEND_API_KEY: "fixture-value",
    AUTH_EMAIL_FROM: "fixture@example.test",
    ...overrides,
  }
  return spawnSync(process.execPath, ["scripts/validate-production-env.mjs"], {
    env,
    encoding: "utf8",
  })
}

test("production validation accepts the public API URL when the server override is unset or empty", () => {
  for (const overrides of [{}, { API_URL: "" }]) {
    const result = validate(overrides)
    assert.equal(result.status, 0, result.stderr)
  }
})

test("production validation accepts a matching server API origin", () => {
  const result = validate({ API_URL: "https://backend.example.test/" })
  assert.equal(result.status, 0, result.stderr)
})

test("production validation rejects mismatched, unsafe, or whitespace-only server overrides", () => {
  for (const API_URL of [
    "https://other.example.test",
    "http://backend.example.test",
    "https://backend.example.test/path",
    "   ",
  ]) {
    const result = validate({ API_URL })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /API_URL/)
  }
})

test("production validation still requires a safe public API origin", () => {
  for (const NEXT_PUBLIC_API_URL of ["", "http://backend.example.test"]) {
    const result = validate({ NEXT_PUBLIC_API_URL })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /NEXT_PUBLIC_API_URL/)
  }
})
