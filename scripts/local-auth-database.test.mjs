import assert from "node:assert/strict"
import test from "node:test"
import { localAuthDatabase } from "./local-auth-database.mjs"

test("local authentication database limits writes and collections", async () => {
  let stage = ""
  const calls = []
  const collection = Object.fromEntries(["aggregate", "insertOne", "findOneAndUpdate", "deleteOne"].map(method =>
    [method, (...args) => { calls.push([method, ...args]); return {} }]))
  const db = localAuthDatabase({ collection: () => collection }, () => ({ stage }))
  assert.throws(() => db.collection("payments"))
  assert.throws(() => db.collection("user").aggregate([{ $out: "payments" }]))
  assert.throws(() => db.collection("user").aggregate([{ $lookup: { from: "payments" } }]))
  assert.throws(() => db.collection("jwks").insertOne({}))
  assert.equal(await db.collection("user").createIndex({ email: 1 }), "existing-index-only")
  stage = "POST /api/auth/sign-in/email"
  db.collection("session").insertOne({ userId: "fixture" })
  assert.throws(() => db.collection("user").insertOne({}))
  db.collection("session").findOneAndUpdate({}, { $set: { expiresAt: new Date(), updatedAt: new Date() } })
  assert.throws(() => db.collection("session").findOneAndUpdate({}, { $set: { userId: "other" } }))
  assert.throws(() => db.collection("user").findOneAndUpdate({}, { $set: { emailVerified: true } }))
  stage = "GET /api/auth/verify-email"
  db.collection("user").findOneAndUpdate({}, { $set: { emailVerified: true, updatedAt: new Date() } })
  assert.throws(() => db.collection("user").findOneAndUpdate({}, { $set: { emailVerified: true, role: "admin" } }))
  stage = "POST /api/auth/sign-out"
  db.collection("session").deleteOne({ token: "fixture" })
  assert.throws(() => db.collection("user").deleteOne({}))
  stage = "POST /api/auth/sign-up/email"
  const options = { session: { inTransaction: () => true } }
  const customer = { role: "customer", active: true, emailVerified: false, isDemo: false }
  assert.throws(() => db.collection("user").insertOne(customer))
  assert.throws(() => db.collection("user").insertOne({ ...customer, role: "admin" }, options))
  assert.throws(() => db.collection("account").insertOne({ providerId: "google", userId: "a", accountId: "a" }, options))
  assert.throws(() => db.collection("account").insertOne({ providerId: "credential", userId: "a", accountId: "b" }, options))
  assert.throws(() => db.collection("session").insertOne({}, options))
  db.collection("user").insertOne(customer, options)
  db.collection("account").insertOne({ providerId: "credential", userId: "a", accountId: "a" }, options)
  assert.equal(calls.length, 6)
})
