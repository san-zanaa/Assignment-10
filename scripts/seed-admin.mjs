#!/usr/bin/env node
/**
 * One-time Administrator seed for EcoCycle.
 *
 * Creates the initial Admin account through the existing Better Auth sign-up
 * endpoint (the same flow used by public registration) and then promotes only
 * that freshly created account to the `admin` role directly in the database.
 * No public registration route, no second authentication library, and no
 * password hashing of our own are introduced.
 *
 * Protected by environment configuration:
 *   - ADMIN_EMAIL and ADMIN_PASSWORD must be set (password: 8-128 characters)
 *   - MONGODB_URL must point at the application database
 *   - BETTER_AUTH_URL must point at the running Next.js app
 *   - the command aborts when any admin already exists or the email is taken,
 *     so it can never overwrite or elevate an existing account twice.
 *
 * Usage: npm run seed:admin   (loads .env when present)
 */

import { MongoClient, ObjectId } from "mongodb"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

function fail(message) {
  console.error(`Admin seed failed: ${message}`)
  process.exit(1)
}

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD || ""
const name = (process.env.ADMIN_NAME || "Administrator").trim()
const mongoUri = process.env.MONGODB_URL || process.env.MONGODB_URI
const origin = (
  process.env.BETTER_AUTH_URL ||
  process.env.CLIENT_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "")

if (!EMAIL_PATTERN.test(email))
  fail("ADMIN_EMAIL must be a valid email address in the environment.")
if (
  password.length < MIN_PASSWORD_LENGTH ||
  password.length > MAX_PASSWORD_LENGTH
)
  fail(
    `ADMIN_PASSWORD must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`
  )
if (!mongoUri) fail("MONGODB_URL is missing from the environment.")

const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 8000 })
let lock
try {
  await client.connect()
  const users = client.db().collection("user")
  const setup = client.db().collection("systemSetup")
  await setup.insertOne({ _id: "initial-admin", createdAt: new Date() })
  lock = setup

  const existingAdmin = await users.findOne(
    { role: "admin" },
    { projection: { _id: 1 } }
  )
  if (existingAdmin)
    throw new Error(
      "an Admin account already exists. This seed is intentionally one-time."
    )

  const existingEmail = await users.findOne(
    { email },
    { projection: { _id: 1 } }
  )
  if (existingEmail) throw new Error("the email address is already registered.")

  const response = await fetch(`${origin}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ name, email, password }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(
      `sign-up was rejected (${response.status}${body.code ? ` ${body.code}` : ""}). Is the app running at ${origin}?`
    )
  }
  const created = await response.json().catch(() => null)
  const createdId = created?.user?.id
  if (
    typeof createdId !== "string" ||
    !createdId ||
    created?.user?.email !== email
  ) {
    throw new Error("the sign-up response did not identify the new account.")
  }
  const ids = ObjectId.isValid(createdId)
    ? [createdId, new ObjectId(createdId)]
    : [createdId]

  const promoted = await users.updateOne(
    { _id: { $in: ids }, email, role: "customer" },
    { $set: { role: "admin", updatedAt: new Date() } }
  )
  if (promoted.matchedCount !== 1) {
    throw new Error(
      "the newly created customer could not be verified in the configured database."
    )
  }

  const verify = await users.findOne(
    { _id: { $in: ids }, email },
    { projection: { role: 1 } }
  )
  if (verify?.role !== "admin")
    throw new Error("the Admin role could not be verified.")
  console.log("Admin seed complete.")
} catch (error) {
  console.error(
    `Admin seed failed: ${error?.code === 11000 ? "another seed is already running." : error instanceof Error && !error.code ? error.message : "database operation failed."}`
  )
  process.exitCode = 1
} finally {
  if (lock) await lock.deleteOne({ _id: "initial-admin" }).catch(() => {})
  await client.close().catch(() => {})
}
