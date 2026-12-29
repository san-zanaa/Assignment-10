import assert from "node:assert/strict"
import test from "node:test"
import { registerHooks } from "node:module"
import { pathToFileURL } from "node:url"
import { resolve } from "node:path"
import { randomUUID } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { symmetricEncrypt } from "better-auth/crypto"
import { SignJWT, generateKeyPair, exportJWK } from "jose"
import { createServer } from "node:http"
import { createRequire } from "node:module"

// An in-memory implementation of the subset of MongoDB used by Better Auth.
// No MongoDB server, network connection, or application environment is used.
process.env.NODE_ENV = "development"
process.env.MONGODB_URI = "mongodb://localhost/test"
process.env.BETTER_AUTH_URL = "http://localhost:3000"
process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000"
process.env.API_URL = "http://localhost:5000"
process.env.BETTER_AUTH_SECRET = "isolated-fixture-secret-at-least-32-characters"
delete process.env.DEMO_DATABASE_NAME
delete process.env.VERCEL
delete process.env.GOOGLE_CLIENT_ID
delete process.env.GOOGLE_CLIENT_SECRET
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") {
      return { url: "data:text/javascript,export%20function%20after(fn)%7BglobalThis.__fixtureAfter%3DPromise.resolve().then(fn)%7D", shortCircuit: true }
    }
    if (specifier === "@/lib/auth-email") {
      return { url: "data:text/javascript,export%20async%20function%20sendAuthEmail(email)%7BglobalThis.__fixtureMail.push(email)%7D", shortCircuit: true }
    }
    if (specifier.startsWith("@/")) {
      const file = specifier.slice(2)
      return next(pathToFileURL(resolve(file + (file.endsWith(".mjs") ? "" : ".ts"))).href, context)
    }
    return next(specifier, context)
  },
})

const rows = Object.fromEntries(["user", "account", "session", "jwks"].map(name => [name, []]))
const writes = []
let failCredentialInsert = false
const equal = (a, b) => String(a) === String(b)
function matches(record, filter) {
  return Object.entries(filter).every(([field, expected]) => {
    if (field === "$and") return expected.every(item => matches(record, item))
    if (field === "$or") return expected.some(item => matches(record, item))
    const actual = record[field]
    if (expected && typeof expected === "object" && !(expected instanceof Date)) {
      if ("$in" in expected) return expected.$in.some(value => equal(actual, value))
      if ("$gt" in expected) return actual > expected.$gt
      if ("$ne" in expected) return !equal(actual, expected.$ne)
    }
    return equal(actual, expected)
  })
}
const fixtureDb = {
  databaseName: "test",
  collection(name) {
    if (!rows[name]) throw new Error("Unexpected collection")
    return {
      async findOne(filter) { return rows[name].find(item => matches(item, filter)) ?? null },
      aggregate(pipeline) {
        let result = rows[name].map(item => ({ ...item }))
        for (const stage of pipeline) {
          if (stage.$match) result = result.filter(item => matches(item, stage.$match))
          else if (stage.$limit) result = result.slice(0, stage.$limit)
          else if (stage.$skip) result = result.slice(stage.$skip)
          else if (stage.$count) result = [{ [stage.$count]: result.length }]
          else if (stage.$project) result = result.map(item => Object.fromEntries(
            Object.entries(stage.$project).filter(([, enabled]) => enabled === 1).map(([key]) => [key, item[key]])
          ))
          else throw new Error("Unsupported fixture aggregation stage")
        }
        return { async toArray() { return result } }
      },
      async insertOne(document) {
        if (name === "account" && failCredentialInsert) throw new Error("Fixture account insert failure")
        const item = { ...document, _id: document._id ?? randomUUID() }
        rows[name].push(item)
        writes.push([name, "insert"])
        return { insertedId: item._id }
      },
      async findOneAndUpdate(filter, update) {
        const item = rows[name].find(item => matches(item, filter))
        if (!item) return { value: null }
        Object.assign(item, update.$set)
        writes.push([name, "update"])
        return { value: { ...item } }
      },
      async deleteOne(filter) {
        const index = rows[name].findIndex(item => matches(item, filter))
        if (index >= 0) rows[name].splice(index, 1)
        writes.push([name, "delete"])
        return { deletedCount: index < 0 ? 0 : 1 }
      },
    }
  },
}
const client = {
  db: () => fixtureDb,
  connect: async () => client,
  startSession() {
    let active = false
    return {
      inTransaction: () => active,
      async withTransaction(callback) {
        const snapshot = Object.fromEntries(Object.entries(rows).map(([name, values]) =>
          [name, values.map(value => ({ ...value }))]))
        active = true
        try { return await callback() }
        catch (error) {
          for (const name of Object.keys(rows)) rows[name] = snapshot[name]
          throw error
        } finally { active = false }
      },
      async endSession() {},
    }
  },
}
globalThis.__fixtureMail = []
globalThis.__ecocycleAuthMongo = {
  uri: process.env.MONGODB_URI, client, connectionState: "connected", connectionPromise: Promise.resolve(),
}
const route = await import("../app/api/auth/[...all]/route.ts")
const authModule = await import("../lib/auth.ts")
await authModule.getAuth().$context
const password = "Fixture-password-only-123!"
const hash = await hashPassword(password)
for (const role of ["admin", "operator", "customer"]) {
  const now = new Date()
  rows.user.push({ _id: role, email: role + "@example.test", name: role, role, emailVerified: true, active: true, createdAt: now, updatedAt: now })
  rows.account.push({ _id: role + "-account", userId: role, accountId: role, providerId: "credential", password: hash, createdAt: now, updatedAt: now })
}
let requestNumber = 0
async function call(path, { method = "GET", body, cookie } = {}) {
  const headers = { origin: "http://localhost:3000", "x-forwarded-for": `192.0.2.${++requestNumber}`, ...(body && { "content-type": "application/json" }), ...(cookie && { cookie }) }
  return route[method](new Request("http://localhost:3000/api/auth/" + path, { method, headers, ...(body && { body: JSON.stringify(body) }) }))
}

test("existing users can sign in, retrieve, refresh and delete sessions", async () => {
  for (const role of ["admin", "operator", "customer"]) {
    const bad = await call("sign-in/email", { method: "POST", body: { email: role + "@example.test", password: "incorrect" } })
    assert.equal(bad.status, 401)
    const before = rows.session.length
    const login = await call("sign-in/email", { method: "POST", body: { email: role + "@example.test", password } })
    assert.equal(login.status, 200)
    assert.equal(rows.session.length, before + 1)
    const cookie = login.headers.get("set-cookie").split(";")[0]
    const session = await call("get-session", { cookie })
    assert.equal(session.status, 200)
    assert.equal((await session.json()).user.role, role)
    rows.session.at(-1).expiresAt = new Date(Date.now() + 1000)
    const refreshed = await call("get-session", { cookie })
    assert.equal(refreshed.status, 200)
    assert.ok(rows.session.at(-1).expiresAt.getTime() > Date.now() + 1000)
    const logout = await call("sign-out", { method: "POST", cookie })
    assert.equal(logout.status, 200)
    assert.equal(rows.session.length, before)
    assert.equal(await (await call("get-session", { cookie })).json(), null)
  }
})

test("expired sessions are removed and restricted account mutation routes are forbidden", async () => {
  const login = await call("sign-in/email", { method: "POST", body: { email: "customer@example.test", password } })
  const cookie = login.headers.get("set-cookie").split(";")[0]
  rows.session.at(-1).expiresAt = new Date(0)
  assert.equal(await (await call("get-session", { cookie })).json(), null)
  assert.equal(rows.session.length, 0)
  for (const path of ["change-password", "request-password-reset", "reset-password", "link-social", "update-user", "admin/create-user"]) {
    assert.equal((await call(path, { method: "POST", body: {}, cookie })).status, 403)
  }
})

test("registration and unverified login do not send email", async () => {
  const originalMailCount = globalThis.__fixtureMail.length
  const beforeUsers = rows.user.length
  const signup = await call("sign-up/email", { method: "POST", body: { name: "Fixture Person", email: "new@example.test", password } })
  assert.equal(signup.status, 200)
  assert.equal(rows.user.length, beforeUsers + 1)
  const user = rows.user.at(-1)
  assert.equal(user.emailVerified, false)
  assert.equal(user.role, "customer")
  assert.equal(rows.account.at(-1).userId.toString(), user._id.toString())
  assert.equal(globalThis.__fixtureMail.length, originalMailCount)
  const escalation = await call("sign-up/email", { method: "POST", body: { name: "Fixture", email: "escalation@example.test", password, role: "admin" } })
  assert.ok(escalation.status >= 400)
  assert.equal(rows.user.length, beforeUsers + 1)
  assert.equal((await call("sign-up/email", { method: "POST", body: { name: "Duplicate", email: "new@example.test", password } })).status, 200)
  assert.equal(rows.user.length, beforeUsers + 1)
  assert.equal(rows.session.length, 0)
  const bad = await call("sign-in/email", { method: "POST", body: { email: "new@example.test", password: "wrong" } })
  assert.equal(bad.status, 401)
  const login = await call("sign-in/email", { method: "POST", body: { email: "new@example.test", password } })
  assert.equal(login.status, 200)
  assert.equal((await login.json()).user.emailVerified, false)
  assert.equal(globalThis.__fixtureMail.length, originalMailCount)
  await call("sign-out", { method: "POST", cookie: login.headers.get("set-cookie").split(";")[0] })
})

test("failed credential creation rolls back a local registration", async () => {
  const before = [rows.user.length, rows.account.length, rows.session.length]
  failCredentialInsert = true
  try {
    const response = await call("sign-up/email", { method: "POST", body: { name: "Failure fixture", email: "rollback@example.test", password } })
    assert.ok(response.status >= 400)
    assert.deepEqual([rows.user.length, rows.account.length, rows.session.length], before)
  } finally { failCredentialInsert = false }
})

test("blocked and inactive accounts remain unable to sign in", async () => {
  for (const field of ["banned", "active"]) {
    const user = rows.user.find(item => item._id === "operator")
    user[field] = field === "banned"
    const response = await call("sign-in/email", { method: "POST", body: { email: user.email, password } })
    assert.ok(response.status === 401 || response.status === 403)
    assert.equal(rows.session.length, 0)
    user[field] = field === "active"
  }
})

test("invalid and expired verification tokens and missing signing keys do not write", async () => {
  const before = writes.length
  const invalid = await call("verify-email?token=invalid")
  assert.equal(invalid.status, 401)
  const expired = await new SignJWT({ email: "customer@example.test", userId: "customer" })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime(2).setIssuedAt(1)
    .sign(new TextEncoder().encode(process.env.BETTER_AUTH_SECRET))
  assert.equal((await call("verify-email?token=" + expired)).status, 401)
  assert.ok((await call("jwks")).status >= 400)
  assert.equal(writes.length, before)
})

test("optional verification sends a stubbed email and verifies only the isolated user", async () => {
  const user = rows.user.find(item => item._id === "customer")
  user.emailVerified = false
  const login = await call("sign-in/email", { method: "POST", body: { email: user.email, password } })
  assert.equal(login.status, 200)
  const cookie = login.headers.get("set-cookie").split(";")[0]
  const beforeMail = globalThis.__fixtureMail.length
  const request = await call("send-verification-email", { method: "POST", cookie, body: { email: user.email } })
  assert.equal(request.status, 200)
  await globalThis.__fixtureAfter
  assert.equal(globalThis.__fixtureMail.length, beforeMail + 1)
  const link = globalThis.__fixtureMail.at(-1).text.match(/http:\/\/localhost:3000\/api\/auth\/verify-email\?[^\s]+/)[0]
  const before = writes.length
  const response = await call("verify-email" + new URL(link).search)
  assert.equal(response.status, 302)
  assert.equal(user.emailVerified, true)
  assert.deepEqual(writes.slice(before), [["user", "update"]])
  await call("sign-out", { method: "POST", cookie })
})

test("existing key signs tokens and backend role checks enforce all three roles", async t => {
  const { publicKey, privateKey } = await generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true })
  const secretConfig = (await authModule.getAuth().$context).secretConfig
  const encrypted = await symmetricEncrypt({ key: secretConfig, data: JSON.stringify(await exportJWK(privateKey)) })
  rows.jwks.push({ _id: "fixture-key", publicKey: JSON.stringify(await exportJWK(publicKey)), privateKey: JSON.stringify(encrypted), alg: "EdDSA", crv: "Ed25519", createdAt: new Date() })
  const jwks = await call("jwks")
  assert.equal(jwks.status, 200)
  const publicKeys = await jwks.json()
  assert.equal(publicKeys.keys.length, 1)
  const server = createServer((req, res) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(publicKeys)) })
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  t.after(() => server.close())
  process.env.BETTER_AUTH_URL = "http://127.0.0.1:" + server.address().port
  process.env.JWT_ISSUER = "http://localhost:3000"
  process.env.JWT_AUDIENCE = "ecocycle-api"
  const require = createRequire(import.meta.url)
  const mongoose = require("../../assignment-10-server/node_modules/mongoose")
  const previousDb = mongoose.connection.db
  const previousState = mongoose.connection.readyState
  mongoose.connection.db = fixtureDb
  mongoose.connection.readyState = 1
  t.after(() => { mongoose.connection.db = previousDb; mongoose.connection.readyState = previousState })
  const { requireRole } = await import("../../assignment-10-server/customer-dashboard.js")
  process.env.BETTER_AUTH_URL = "http://localhost:3000"
  for (const role of ["admin", "operator", "customer"]) {
    rows.user.find(user => user._id === role).emailVerified = false
    const login = await call("sign-in/email", { method: "POST", body: { email: role + "@example.test", password } })
    assert.equal(login.status, 200)
    const cookie = login.headers.get("set-cookie").split(";")[0]
    const tokenResponse = await call("token", { cookie })
    assert.equal(tokenResponse.status, 200)
    const { token } = await tokenResponse.json()
    for (const required of ["admin", "operator", "customer"]) {
      let status = 200
      let next = false
      const req = { get: name => name.toLowerCase() === "authorization" ? "Bearer " + token : undefined }
      const res = { status(code) { status = code; return this }, json() { return this } }
      await requireRole(required)(req, res, () => { next = true })
      assert.equal(status, role === required ? 200 : 403)
      assert.equal(next, role === required)
    }
    await call("sign-out", { method: "POST", cookie })
  }
})
