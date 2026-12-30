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
    MONGODB_URI: ["mongodb:", "", "db.example.test", "waste"].join("/"),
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

test("production command enforces the database guard for every Vercel environment", () => {
  for (const VERCEL_ENV of ["production", "preview", "development"]) {
    const good = validate({ VERCEL_ENV, MONGODB_URI: "mongodb://db.example/%77aste?authSource=admin" })
    assert.equal(good.status, 0, `valid URI failed for ${VERCEL_ENV}`)
    for (const database of ["test", "ecocycle_local_demo", "waste-collect", "other"]) {
      const bad = validate({ VERCEL_ENV, MONGODB_URI: `mongodb://db.example/${database}?authSource=waste` })
      assert.equal(bad.status, 1, `invalid database passed for ${VERCEL_ENV}`)
      assert.match(bad.stderr, /must select the waste database/)
    }
    const conflict = validate({ VERCEL_ENV, MONGODB_URL: "mongodb://db.example/test" })
    assert.equal(conflict.status, 1)
    assert.match(conflict.stderr, /must match/)
  }
})

test("production URI diagnostics expose only safe checks and do not bypass the guard", () => {
  const uri = "mongodb+srv://diag-user-marker:diag-password-marker@diag-host-marker/waste#diag-fragment-marker"
  const result = validate({ MONGODB_URI: uri })
  const output = `${result.stdout}\n${result.stderr}`

  assert.equal(result.status, 1)
  assert.match(result.stderr, /MongoDB URI must use mongodb:\/\/ or mongodb\+srv:\/\//)
  assert.match(result.stdout, /\"selectedVariable\":\"MONGODB_URI\"/)
  assert.match(result.stdout, /\"parsingSucceeded\":false/)
  assert.match(result.stdout, /\"firstFailedCondition\":\"fragment-absent\"/)
  assert.match(result.stdout, /\"pathnameSegmentCount\":1/)
  for (const marker of ["diag-user-marker", "diag-password-marker", "diag-host-marker", "diag-fragment-marker"]) {
    assert.equal(output.includes(marker), false)
  }
})
