import assert from "node:assert/strict"
import test from "node:test"
import { createContentSecurityPolicy } from "./csp-policy.mjs"

test("script policy requires a nonce and keeps existing security directives", () => {
  const policy = createContentSecurityPolicy({
    nonce: "YWJjZA==",
    apiOrigin: "https://api.example.test/ignored-path",
    productionHttps: true,
  })

  assert.match(policy, /script-src 'self' 'nonce-YWJjZA=='/)
  assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/)
  assert.doesNotMatch(policy, /unsafe-eval/)
  assert.match(policy, /connect-src 'self' https:\/\/api\.example\.test/)
  assert.match(policy, /frame-src https:\/\/checkout\.stripe\.com/)
  assert.match(policy, /upgrade-insecure-requests/)
  assert.match(createContentSecurityPolicy({ nonce: "YWJjZA==", apiOrigin: "invalid", productionHttps: false }), /connect-src 'self' 'self'/)
  assert.throws(() => createContentSecurityPolicy({ nonce: "not safe' nonce", apiOrigin: "https://api.example.test", productionHttps: false }))
})

test("allow React debugging only for local development", () => {
  const options = { nonce: "YWJjZA==", apiOrigin: "http://localhost:5000", productionHttps: false }
  assert.doesNotMatch(createContentSecurityPolicy(options), /unsafe-eval/)
  assert.match(createContentSecurityPolicy({ ...options, localDevelopment: true }), /script-src[^;]*'unsafe-eval'/)
  assert.doesNotMatch(createContentSecurityPolicy({ ...options, productionHttps: true, localDevelopment: true }), /unsafe-eval/)
})
