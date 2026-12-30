import assert from "node:assert/strict"
import { spawn, execFile } from "node:child_process"
import { checkBrowser } from "./browser-workflows.mjs"
import { promisify } from "node:util"
import { randomBytes, randomUUID } from "node:crypto"
import { join } from "node:path"
import { setTimeout as wait } from "node:timers/promises"
import { createServer } from "node:http"
import { MongoClient, ObjectId } from "mongodb"

// Each run uses a new database on the supplied test cluster. No reset or drop.
const source = process.env.E2E_MONGODB_URI
const serviceAreasOnly = process.argv.includes("--service-areas")
const categoryFlow = process.argv.includes("--category-flow")
if (!source)
  throw new Error("Set E2E_MONGODB_URI to a test replica set connection.")
const database = "ecocycle_e2e_" + randomBytes(8).toString("hex")
const uri = source.replace(
  /^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/[^?]*)?/,
  "$1/" + database
)
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
const db = client.db()
assert.equal(db.databaseName, database)
const port = 3400 + Math.floor(Math.random() * 500)
const origin = "http://localhost:" + port
const api = "http://127.0.0.1:" + (port + 1) + "/api"
const password = () => randomBytes(32).toString("base64url")
const env = {
  ...process.env,
  // The isolated workflow database must never bypass production database guards.
  NODE_ENV: "development",
  DEMO_DATABASE_NAME: database,
  MONGODB_URI: uri,
  MONGODB_URL: uri,
  PORT: String(port + 1),
  CLIENT_URL: origin,
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: password(),
  API_URL: "http://127.0.0.1:" + (port + 2),
  NEXT_PUBLIC_API_URL: api.slice(0, -4),
  JWT_ISSUER: origin,
  JWT_AUDIENCE: "ecocycle-api",
  ADMIN_EMAIL: "admin@example.test",
  ADMIN_PASSWORD: password(),
  ADMIN_ROLE: "ADMIN",
  DEMO_CUSTOMER_PASSWORD: password(),
  DEMO_OPERATOR_PASSWORD: password(),
}
const server = join(process.cwd(), "../assignment-10-server")
const processes = []
const sessions = []
let failureMode = ""
let stage = "startup"
const proxy = createServer(async (req, res) => {
  if (req.url.split("?")[0] === "/api/customer/pickup-options" && failureMode === "invalid-options") {
    res.setHeader("Content-Type", "application/json")
    return res.end(JSON.stringify({ success: true, data: { categories: [] } }))
  }
  if (req.url.split("?")[0] === "/api/customer/pickup-options" && failureMode === "options-error") {
    res.writeHead(503, { "content-type": "application/json" })
    return res.end(JSON.stringify({ success: false, message: "Database unavailable" }))
  }
  if (failureMode === "disconnect") return res.destroy()
  if (failureMode === "delay") await wait(2500)
  try {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const response = await fetch(api.slice(0, -4) + req.url, {
      method: req.method,
      headers: {
        authorization: req.headers.authorization || "",
        "x-ecocycle-data": req.headers["x-ecocycle-data"] || "",
        "content-type": "application/json",
      },
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    })
    res.writeHead(response.status, { "content-type": "application/json" })
    res.end(await response.text())
  } catch {
    res.destroy()
  }
})

function start(cwd, args) {
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    stdio: "ignore",
    windowsHide: true,
  })
  processes.push(child)
  return child
}
async function ready(url) {
  for (let n = 0; n < 90; n++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(2000) })).ok) return
    } catch {
      /* Wait for the service to listen. */
    }
    await wait(400)
  }
  throw new Error("Service unavailable: " + url)
}
async function authRequest(path, body, cookie = "") {
  const send = () =>
    fetch(origin + "/api/auth/" + path, {
      method: body ? "POST" : "GET",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    })
  const response = await send()
  if (response.status !== 429) return response
  const seconds = Number(response.headers.get("x-retry-after"))
  assert.ok(seconds > 0 && seconds <= 60, "Unexpected auth rate-limit window")
  await wait((seconds + 1) * 1000)
  return send()
}
async function auth(path, body, cookie = "", status = 200) {
  const response = await authRequest(path, body, cookie)
  assert.equal(
    response.status,
    status,
    "auth " + path + " HTTP " + response.status
  )
  const data = await response.json()
  return {
    data,
    cookie: response.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; "),
  }
}
async function login(email, pass, role) {
  const { data, cookie } = await auth("sign-in/email", {
    email,
    password: pass,
  })
  assert.equal(data.user.role, role)
  const account = {
    id: data.user.id,
    cookie,
    token: (await auth("token", undefined, cookie)).data.token,
  }
  sessions.push(account)
  return account
}
async function call(
  actor,
  path,
  status = 200,
  body,
  method = body ? "POST" : "GET"
) {
  const response = await fetch(api + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(actor?.token && { authorization: "Bearer " + actor.token }),
      ...(actor?.demo && { "x-ecocycle-data": "demo" }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  })
  assert.equal(
    response.status,
    status,
    method + " " + path + " HTTP " + response.status + " expected " + status
  )
  const json = await response.json()
  assert.equal(json.success, status < 400, path)
  return json.data
}
const patch = (actor, path, body, status = 200) =>
  call(actor, path, status, body, "PATCH")
const page = async (account, path, ...expected) => {
  const response = await fetch(origin + path, {
    headers: {
      cookie:
        account.cookie + (account.demo ? "; ecocycle-admin-data=demo" : ""),
    },
    signal: AbortSignal.timeout(45000),
    redirect: "manual",
  })
  assert.equal(response.status, 200, path + " HTTP " + response.status)
  const html = await response.text()
  for (const value of expected)
    assert.ok(html.includes(value), path + " missing " + value)
  return html
}
const date = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
const schedule = { scheduledDate: date, scheduledTime: "10:30" }
const first = {
  name: "Workflow Customer",
  email: "customer@example.test",
  password: password(),
}
const second = {
  name: "Other Customer",
  email: "other@example.test",
  password: password(),
}
const operator = {
  name: "Pickup Operator",
  email: "operator@example.test",
  password: password(),
  role: "operator",
}
const otherOperator = {
  ...operator,
  email: "other-operator@example.test",
  password: password(),
}
const users = db.collection("user")
const requests = db.collection("collectionRequests")
const payments = db.collection("payments")
const notifications = db.collection("notifications")

async function checkAccounts() {
  stage = "accounts"
  await promisify(execFile)(process.execPath, ["seed-admin.js"], {
    cwd: server,
    env,
    timeout: 45000,
  })
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "admin")
  const registered = await auth("sign-up/email", first)
  assert.equal(registered.data.user.role, "customer")
  await auth("sign-out", {}, registered.cookie)
  const customer = await login(first.email, first.password, "customer")
  const registrationNotice = await notifications.findOne({
    recipientId: new ObjectId(admin.id),
    recipientRole: "admin",
    isDemo: false,
    type: "CUSTOMER_REGISTERED",
    eventKey: "customer-registered:" + registered.data.user.id,
  })
  assert.ok(registrationNotice, "Admin receives a notice after customer registration")
  for (const role of ["admin", "operator"]) {
    const email = role + "-signup@example.test"
    const response = await authRequest("sign-up/email", {
      ...second,
      email,
      role,
      isDemo: true,
      active: false,
    })
    assert.ok(
      [200, 400, 403, 422].includes(response.status),
      "signup role attempt HTTP " + response.status
    )
    const user = await users.findOne({ email })
    if (user) {
      assert.equal(user.role, "customer")
      assert.notEqual(user.isDemo, true)
      assert.notEqual(user.active, false)
    }
  }
  await auth("sign-up/email", second)
  const other = await login(second.email, second.password, "customer")
  await auth("admin/create-user", operator, admin.cookie)
  await auth("admin/create-user", otherOperator, admin.cookie)
  const op = await login(operator.email, operator.password, "operator")
  const otherOp = await login(
    otherOperator.email,
    otherOperator.password,
    "operator"
  )
  await auth(
    "admin/create-user",
    { ...operator, email: "denied@example.test" },
    customer.cookie,
    403
  )
  await auth(
    "admin/set-role",
    { userId: customer.id, role: "admin" },
    customer.cookie,
    403
  )
  await auth(
    "admin/create-user",
    { ...operator, email: "admin-denied@example.test", role: "admin" },
    admin.cookie,
    403
  )
  await auth(
    "sign-up/email",
    { ...second, email: "demo.customer.01@ecocycle.test" },
    "",
    403
  )
  await call(null, "/customer/dashboard", 401)
  await call({ token: "invalid" }, "/operator/requests", 401)
  await call(customer, "/admin/requests", 403)
  await call(customer, "/operator/dashboard", 403)
  await call(op, "/admin/analytics", 403)
  await call(op, "/customer/requests", 403)
  await page(
    customer,
    "/admin/dashboard",
    "This dashboard is not for your account"
  )
  await page(op, "/dashboard", "This dashboard is not for your account")
  const initial = await call(customer, "/customer/dashboard")
  assert.equal(initial.totalRequests, 0)
  await page(customer, "/dashboard/my-requests", "No pickup requests yet")
  await page(customer, "/dashboard/request-pickup", "New pickup request")
  await page(customer, "/dashboard/my-requests/UNKNOWN", "Request not found")
  await page(op, "/operator/requests/UNKNOWN", "Assigned request not found")
  await call(customer, "/customer/requests/%24invalid", 400)
  await call(admin, "/admin/payments/invalid", 400)
  await call(admin, "/admin/payments/" + new ObjectId(), 404)
  await patch(admin, "/admin/customers/" + other.id + "/status", {
    active: false,
  })
  await call(other, "/customer/dashboard", 403)
  await patch(admin, "/admin/customers/" + other.id + "/status", {
    active: true,
  })
  await patch(admin, "/admin/customers/" + other.id + "/profile", {
    name: "Renamed Customer",
  })
  assert.equal(
    (await call(admin, "/admin/customers/" + other.id)).customer.name,
    "Renamed Customer"
  )
  await patch(admin, "/admin/operators/" + otherOp.id + "/profile", {
    name: "Renamed Operator",
  })
  await patch(admin, "/admin/operators/" + otherOp.id + "/status", {
    active: false,
  })
  await call(otherOp, "/operator/dashboard", 403)
  await patch(op, "/operator/profile", { name: "Updated Operator" })
  await patch(op, "/operator/profile", { role: "admin", name: "Invalid" }, 400)
  assert.equal((await call(op, "/operator/profile")).name, "Updated Operator")
  await auth("update-user", { name: "Updated Customer" }, customer.cookie)
  assert.equal(
    (await users.findOne({ _id: new ObjectId(customer.id) })).name,
    "Updated Customer"
  )
  await page(customer, "/dashboard/profile", "Updated Customer")
  await page(op, "/operator/profile", "Updated Operator")
  console.log(
    "PASS registration, login, role restrictions, profile and account management, empty and missing states"
  )
  return { admin, customer, other, op, otherOp }
}
async function checkPickup({ admin, customer, other, op, otherOp }) {
  stage = "catalog and booking"
  const locations = db.collection("serviceAreas")
  const mirpur = await locations.insertOne({ name: "Mirpur", active: true, isDemo: false })
  const seedRates = () => promisify(execFile)(process.execPath, ["seed-buyback-rates.js"], {
    cwd: server, env, timeout: 30000,
  })
  await seedRates()
  const rates = await call(admin, "/admin/buyback-rates")
  assert.equal(rates.length, 10)
  assert.ok(rates.every((rate) => rate.status === "PROPOSED" && rate.area === "Mirpur"))
  const copper = rates.find((rate) => rate.material === "Copper")
  assert.equal(copper.ratePerKg, 1000)
  const path = "/admin/buyback-rates/" + copper.id
  const confirm = { action: "confirm", revision: 1 }
  await patch(customer, path, confirm, 403)
  await patch({ ...admin, demo: true }, path, confirm, 403)
  await patch(admin, path, confirm)
  await patch(admin, path, confirm, 409)
  await patch(admin, path, { action: "propose", revision: 2, ratePerKg: 999 })
  await seedRates()
  const updated = (await call(admin, "/admin/buyback-rates")).find((rate) => rate.id === copper.id)
  assert.deepEqual(updated.history.map(({ status, ratePerKg }) => [status, ratePerKg]), [
    ["PROPOSED", 1000], ["CONFIRMED", 1000], ["PROPOSED", 999],
  ])
  assert.deepEqual(await call({ ...admin, demo: true }, "/admin/buyback-rates"), [])
  const emptyOptions = await call(customer, "/customer/pickup-options")
  assert.deepEqual(emptyOptions.categories, [])
  const seedFees = async () => {
    try {
      await promisify(execFile)(process.execPath, ["seed-mirpur-fees.js"], {
        cwd: server, env, timeout: 60000,
      })
    } catch (error) {
      console.error("Mirpur fee seed failed", error.code, error.killed, error.stderr?.match(/Collection fee seed failed: [\w ]+/)?.[0])
      throw error
    }
  }
  await seedFees()
  const fees = (await call(admin, "/admin/categories")).categories
  assert.equal(fees.length, 10)
  assert.ok(fees.every(fee => !fee.active && fee.pendingApproval && fee.areaName === "Mirpur"))
  assert.deepEqual((await call(customer, "/customer/pickup-options")).categories, [])
  const pet = fees.find(fee => fee.name === "PET Plastic Bottles")
  const feePath = "/admin/categories/" + pet.id
  const approval = { active: true, approvedPricePerKg: 5 }
  await patch(customer, feePath + "/status", approval, 403)
  await patch(admin, feePath + "/status", { active: true }, 400)
  await patch(admin, feePath + "/status", { ...approval, approvedPricePerKg: 25 }, 400)
  const estimate = {
    serviceAreaId: String(mirpur.insertedId),
    categories: [{ categoryId: pet.id, estimatedWeight: 2 }],
  }
  await call(customer, "/customer/pickup-options/estimate", 422, estimate)
  await patch(admin, feePath + "/status", approval)
  assert.equal((await call(customer, "/customer/pickup-options/estimate", 200, estimate)).estimatedFee, 10)
  await call(customer, "/customer/pickup-options/estimate", 422, { ...estimate, serviceAreaId: "another-area" })
  if (serviceAreasOnly) {
    const booking = await call(customer, "/customer/requests", 201, {
      ...estimate, idempotencyKey: randomUUID(), contactName: "Test Customer", phone: "01700000000",
      address: "House 8, Mirpur, Dhaka", preferredDate: date, preferredTime: "09:30",
    })
    await patch(admin, feePath, { name: pet.name, description: pet.description, pricePerKg: 7 })
    await seedFees()
    const edited = (await call(admin, "/admin/categories")).categories.find(fee => fee.id === pet.id)
    assert.equal(edited.pricePerKg, 7)
    assert.ok(edited.pendingApproval && !edited.active)
    await patch(admin, feePath + "/status", approval, 400)
    await call(customer, "/customer/pickup-options/estimate", 422, estimate)
    const manage = "/admin/requests/" + booking.requestNumber
    const assigned = "/operator/requests/" + booking.requestNumber
    await call(admin, manage + "/approve", 200, {})
    await call(admin, manage + "/assign", 200, { operatorId: op.id, ...schedule })
    await call(op, assigned + "/collect", 200, {})
    await call(op, assigned + "/weights", 200, { weights: [{ categoryIndex: 0, actualWeight: 3.25 }] })
    const saved = await requests.findOne({ requestNumber: booking.requestNumber })
    assert.equal(saved.categories[0].unitPrice, 5)
    assert.equal(saved.finalFee, 16.25)
  }
  await patch(admin, feePath + "/status", { active: false })
  console.log("PASS Mirpur fee approval, area restrictions, and separation from buyback rates")
  await page(admin, "/admin/categories", "Live pickups need an active waste category", "Buyback market references", "Collection pricing coverage")
  await patch(admin, "/admin/service-areas/" + mirpur.insertedId + "/status", { active: false })
  console.log("PASS buyback proposals, Admin approval, revision history and collection fee isolation")
  const category = {
    name: "Paper",
    description: "Clean paper and flattened cardboard.",
    pricePerKg: 12.5,
    active: true,
  }
  const paper = await call(admin, "/admin/categories", 201, category)
  const glass = await call(admin, "/admin/categories", 201, {
    ...category,
    name: "Glass fixture",
    pricePerKg: 5,
  })
  const seed = async () => {
    const runSeed = () => promisify(execFile)(process.execPath, ["seed-bangladesh-service-areas.js"], {
      cwd: server, env, timeout: 90000,
    })
    try {
      await runSeed()
    } catch (error) {
      if (!error.stderr?.includes("ServerSelectionError")) throw error
      await runSeed()
    }
  }
  await seed()
  assert.equal(await locations.countDocuments({ active: false, seedKey: { $exists: true } }), 58)
  const city = await locations.findOne({ kind: "city", name: "Dhaka" })
  const zone = await locations.findOne({ kind: "zone", name: "Mirpur", parentId: city._id })
  const area = await locations.findOne({ kind: "area", name: "Mirpur 6–14", parentId: zone._id })
  const statusPath = (record) => "/admin/service-areas/" + record._id + "/status"
  const activate = { active: true, verified: true }
  await patch(customer, statusPath(city), activate, 403)
  await patch(admin, statusPath(zone), activate, 400)
  await patch(admin, statusPath(city), activate)
  await patch(admin, statusPath(zone), activate)
  await patch(admin, statusPath(area), { active: true }, 400)
  await patch(admin, statusPath(area), activate)
  const areaPath = "/admin/service-areas/" + area._id
  const categoryPath = "/admin/categories/" + paper.id
  const selectedArea = String(area._id)
  await patch(admin, areaPath, { name: "Uttara" })
  const coverageBefore = (await call(admin, "/admin/categories")).feeCatalog
  assert.equal(coverageBefore.find(category => category.id === paper.id).fees.some(fee => fee.serviceAreaId === selectedArea), false)
  const publishFee = async (id, pricePerKg) => {
    const url = "/admin/categories/" + id
    await patch(admin, url, { fee: { serviceAreaId: selectedArea, pricePerKg } })
    await patch(admin, url + "/status", { serviceAreaId: selectedArea, approvedPricePerKg: pricePerKg, active: true })
  }
  await patch(admin, categoryPath, { fee: { serviceAreaId: selectedArea, pricePerKg: category.pricePerKg } })
  const draft = (await call(admin, "/admin/categories")).feeCatalog.find(item => item.id === paper.id).fees.find(fee => fee.serviceAreaId === selectedArea)
  assert.equal(draft.status, "DRAFT")
  assert.equal(draft.active, false)
  await page(admin, "/admin/categories", "Collection pricing coverage", "Uttara", "Draft")
  await patch(admin, categoryPath + "/status", { serviceAreaId: selectedArea, approvedPricePerKg: category.pricePerKg, active: true })
  let uttaraOptions = await call(customer, "/customer/pickup-options?serviceAreaId=" + selectedArea)
  assert.deepEqual(uttaraOptions.categories.map(item => [item.name, item.pricePerKg]), [["Paper", 12.5]])
  const singleBooking = {
    categories: [{ categoryId: paper.id, estimatedWeight: 2 }], contactName: "Uttara Customer", phone: "01000000002",
    serviceAreaId: selectedArea, address: "House 12, Road 4, Uttara, Dhaka", preferredDate: date, preferredTime: "09:30", idempotencyKey: randomUUID(),
  }
  const uttaraBooking = await call(customer, "/customer/requests", 201, singleBooking)
  assert.equal(uttaraBooking.estimatedFee, 25)
  assert.equal((await call(admin, "/admin/requests")).requests.some(request => request.requestNumber === uttaraBooking.requestNumber), true)
  await publishFee(glass.id, 5)
  uttaraOptions = await call(customer, "/customer/pickup-options?serviceAreaId=" + selectedArea)
  assert.deepEqual(uttaraOptions.categories.map(item => [item.name, item.pricePerKg]), [["Glass fixture", 5], ["Paper", 12.5]])
  console.log("PASS Uttara draft, approval, partial pricing availability, request submission, and Admin visibility")
  await publishFee(paper.id, category.pricePerKg)
  await publishFee(glass.id, 5)
  const optionsPath = "/customer/pickup-options?serviceAreaId=" + selectedArea
  await patch(admin, areaPath, { name: "Mirpur 10" })
  await seed()
  assert.equal(await locations.countDocuments(), 59)
  assert.equal((await locations.findOne({ _id: area._id })).name, "Mirpur 10")
  await page(admin, "/admin/service-areas?search=Uttara", "Uttara")
  const booking = {
    categories: [
      { categoryId: paper.id, estimatedWeight: 2.5 },
      { categoryId: glass.id, estimatedWeight: 3 },
    ],
    contactName: "Updated Customer",
    phone: "01000000001",
    serviceAreaId: String(area._id),
    address: "House 8, Mirpur 10, Dhaka",
    preferredDate: date,
    preferredTime: "09:30",
    instructions: "Use the side entrance.",
    idempotencyKey: randomUUID(),
  }
  const submit = (body, status = 201) =>
    call(customer, "/customer/requests", status, body)
  await submit({ ...booking, finalFee: 1 }, 400)
  await submit({ ...booking, operatorId: op.id }, 400)
  await submit({ ...booking, customerId: other.id }, 400)
  await submit({ ...booking, isDemo: true }, 400)
  await submit({ ...booking, preferredDate: "2020-01-01" }, 400)
  await patch(admin, areaPath + "/status", { active: false })
  await submit(booking, 422)
  await patch(admin, areaPath + "/status", activate)
  await patch(admin, statusPath(zone), { active: false })
  assert.deepEqual((await call(customer, "/customer/pickup-options")).serviceAreas, [])
  await submit(booking, 422)
  await patch(admin, statusPath(zone), activate)
  await patch(admin, categoryPath + "/status", { serviceAreaId: selectedArea, active: false })
  await submit(booking, 422)
  await patch(admin, categoryPath + "/status", { serviceAreaId: selectedArea, active: true, approvedPricePerKg: category.pricePerKg })
  const options = await call(
    { ...customer, demo: true },
    optionsPath
  )
  assert.equal(options.categories.length, 2)
  assert.deepEqual(options.serviceAreas, [{ id: String(area._id), name: "Dhaka > Mirpur > Mirpur 10" }])
  const original = await submit(booking)
  assert.equal((await requests.findOne({ requestNumber: original.requestNumber })).pickup.serviceAreaName, options.serviceAreas[0].name)
  console.log("PASS Bangladesh import, Admin verification, parent availability, customer selection and pickup persistence")
  if (serviceAreasOnly) return
  const number = original.requestNumber
  const mine = "/customer/requests/" + number
  const manage = "/admin/requests/" + number
  const assignment = "/operator/requests/" + number
  assert.equal(original.estimatedFee, 46.25)
  assert.equal(original.paymentStatus, "UNPAID")
  assert.equal((await submit(booking, 200)).id, original.id)
  await submit({ ...booking, address: "Changed address, Dhaka" }, 409)
  await call(other, mine, 404)
  await call(other, mine + "/cancel", 404, {})
  assert.equal((await call(other, "/customer/requests")).filteredTotal, 0)
  assert.equal(
    (await call(customer, "/customer/requests")).requests[0].requestNumber,
    number
  )
  assert.equal(
    (await call(admin, "/admin/requests")).requests[0].requestNumber,
    number
  )
  assert.equal(
    (await call(admin, "/admin/analytics")).overview.totalPickupRequests,
    1
  )
  await page(customer, "/dashboard/my-requests", number)
  await page(admin, "/admin/requests", number)
  await patch(admin, categoryPath, {
    name: "Cardboard fixture",
    pricePerKg: 60,
    description: category.description,
  })
  assert.equal((await call(admin, manage)).categories[0].categoryName, "Paper")
  assert.equal((await call(customer, mine)).categories[0].unitPrice, 12.5)
  await call(admin, manage + "/assign", 409, { operatorId: op.id, ...schedule })
  await call(admin, manage + "/approve", 200, {})
  await call(admin, manage + "/approve", 409, {})
  await call(admin, manage + "/reject", 409, {
    reason: "This request is approved.",
  })
  await call(admin, manage + "/assign", 400, {
    operatorId: otherOp.id,
    ...schedule,
  })
  await patch(admin, "/admin/operators/" + otherOp.id + "/status", {
    active: true,
  })
  await call(admin, manage + "/assign", 200, {
    operatorId: otherOp.id,
    ...schedule,
  })
  await call(admin, manage + "/assign", 200, { operatorId: op.id, ...schedule })
  await call(admin, manage + "/schedule", 200, {
    ...schedule,
    scheduledTime: "11:30",
  })
  await call(otherOp, assignment, 404)
  await call(otherOp, assignment + "/collect", 404, {})
  await call(otherOp, assignment + "/weights", 404, {
    weights: [{ categoryIndex: 0, actualWeight: 2 }],
  })
  await call(otherOp, assignment + "/recycling", 404, {
    categoryIndex: 0,
    recyclableWeight: 1,
    nonRecyclableWeight: 1,
  })
  assert.equal((await call(otherOp, "/operator/requests")).total, 0)
  assert.equal(
    (await call(op, "/operator/dashboard")).stats.scheduledPickups,
    1
  )
  const event = (
    await call(op, "/operator/schedule?from=" + date + "&to=" + date)
  ).events[0]
  assert.equal(event.scheduledTime, "11:30")
  const assigned = await call(op, assignment)
  assert.equal(assigned.customer.phone, booking.phone)
  assert.equal(assigned.pickup.address, booking.address)
  assert.equal(assigned.pickup.instructions, booking.instructions)
  assert.equal((await call(customer, mine)).operatorName, "Updated Operator")
  await page(op, "/operator/requests/" + number, booking.address, booking.phone)
  await page(op, "/operator/schedule?date=" + date, number)
  await patch(
    admin,
    "/admin/operators/" + op.id + "/status",
    { active: false },
    409
  )
  await call(op, assignment + "/collect", 400, { paymentStatus: "PAID" })
  await call(op, assignment + "/weights", 409, {
    weights: [{ categoryIndex: 0, actualWeight: 2 }],
  })
  await call(op, assignment + "/collect", 200, {})
  await call(op, assignment + "/collect", 409, {})
  await call(customer, mine + "/cancel", 409, {})
  await call(admin, manage + "/assign", 409, {
    operatorId: otherOp.id,
    ...schedule,
  })
  assert.equal((await call(customer, mine)).status, "COLLECTED")
  assert.equal((await call(admin, manage)).status, "COLLECTED")
  const weights = [
    { categoryIndex: 0, actualWeight: 2.25 },
    { categoryIndex: 1, actualWeight: 4 },
  ]
  await call(op, assignment + "/weights", 400, { weights, finalFee: 1 })
  await call(op, assignment + "/weights", 400, {
    weights: [{ ...weights[0], unitPrice: 0 }, weights[1]],
  })
  await call(op, assignment + "/weights", 400, {
    weights: [{ categoryIndex: 0, actualWeight: -1 }],
  })
  await call(op, assignment + "/weights", 400, { weights: [weights[0]] })
  await call(op, assignment + "/weights", 200, { weights })
  await call(op, assignment + "/weights", 409, { weights })
  await call(op, assignment + "/recycling", 409, {
    categoryIndex: 0,
    recyclableWeight: 2,
    nonRecyclableWeight: 0.25,
  })
  const saved = await requests.findOne({ requestNumber: number })
  assert.equal(saved.finalFee, 48.13)
  assert.equal(saved.status, "AWAITING_PAYMENT")
  assert.equal(saved.paymentStatus, "UNPAID")
  assert.equal(saved.isDemo, false)
  const expected = [
    "REQUESTED",
    "APPROVED",
    "SCHEDULED",
    "COLLECTED",
    "AWAITING_PAYMENT",
  ]
  for (const actor of [admin, op, customer]) {
    const url = actor === admin ? manage : actor === op ? assignment : mine
    const view = await call(actor, url)
    assert.equal(view.status, saved.status)
    assert.deepEqual(
      view.categories.map((c) => c.actualWeight),
      [2.25, 4]
    )
    if (actor !== op) assert.equal(view.finalFee, saved.finalFee)
    assert.deepEqual(
      view.timeline.map((e) => e.status),
      expected,
      url + " timeline"
    )
  }
  const history = await call(op, "/operator/history")
  assert.equal(history.records[0].requestNumber, number)
  assert.equal(
    (await call(op, "/operator/dashboard")).stats.totalActualWeightKg,
    6.25
  )
  assert.equal(
    (await call(customer, "/customer/dashboard")).requests[0].finalFee,
    48.13
  )
  assert.equal(
    (await call(customer, "/customer/recycling-impact")).summary
      .completedCollections,
    0
  )
  assert.equal((await call(admin, "/admin/recycling")).total, 2)
  assert.equal(
    (await call(admin, "/admin/analytics")).overview.totalCollectedWeight,
    6.25
  )
  const customerNotices = await call(customer, "/customer/notifications?page=1&pageSize=50")
  const adminNotices = await call(admin, "/admin/notifications?page=1&pageSize=50")
  const operatorNotices = await call(op, "/operator/notifications?page=1&pageSize=50")
  assert.ok(customerNotices.notifications.some((item) => item.type === "REQUEST_SUBMITTED" && item.relatedRequestNumber === number))
  assert.ok(customerNotices.notifications.some((item) => item.type === "REQUEST_APPROVED" && item.relatedRequestNumber === number))
  assert.ok(customerNotices.notifications.some((item) => item.type === "OPERATOR_ASSIGNED" && item.relatedRequestNumber === number))
  assert.ok(customerNotices.notifications.some((item) => item.type === "COLLECTION_COMPLETED" && item.relatedRequestNumber === number))
  assert.ok(adminNotices.notifications.some((item) => item.type === "REQUEST_SUBMITTED" && item.relatedRequestNumber === number))
  assert.ok(adminNotices.notifications.some((item) => item.type === "COLLECTION_COMPLETED" && item.relatedRequestNumber === number))
  assert.ok(operatorNotices.notifications.some((item) => ["OPERATOR_ASSIGNED", "OPERATOR_ASSIGNMENT_CHANGED"].includes(item.type) && item.relatedRequestNumber === number))
  assert.equal((await call(customer, "/customer/notifications/unread-count")).unreadCount, customerNotices.unreadCount)
  await call(null, "/customer/notifications", 401)
  await call(admin, "/customer/notifications", 403)
  await call(customer, "/admin/notifications", 403)
  const submissionNotice = await notifications.findOne({
    recipientId: new ObjectId(customer.id), recipientRole: "customer",
    type: "REQUEST_SUBMITTED", relatedRequestNumber: number,
  })
  assert.ok(submissionNotice)
  await call(other, `/customer/notifications/${submissionNotice._id}/read`, 404, {}, "PATCH")
  const onePage = await call(customer, "/customer/notifications?page=1&pageSize=1")
  assert.equal(onePage.pageSize, 1)
  assert.ok(onePage.total > 1)
  await call(customer, `/customer/notifications/${submissionNotice._id}/read`, 200, {}, "PATCH")
  assert.equal((await notifications.findOne({ _id: submissionNotice._id })).isRead, true)
  const markedAll = await call(customer, "/customer/notifications/read-all", 200, {}, "PATCH")
  assert.ok(markedAll.updatedCount > 0)
  const countAfterRead = await call(customer, "/customer/notifications/unread-count")
  assert.equal(countAfterRead.unreadCount, 0)
  await call(customer, `/customer/notifications/${submissionNotice._id}`, 200, undefined, "DELETE")
  await call(customer, `/customer/notifications/not-an-id/read`, 400, {}, "PATCH")
  await page(customer, "/dashboard/notifications", "Notifications", "Pickup")
  assert.equal(
    (await call(customer, "/customer/payments")).summary.totalPayments,
    0
  )
  assert.equal((await call(admin, "/admin/payments")).stats.totalRevenue, 0)
  await page(
    customer,
    "/dashboard/my-requests/" + number,
    "48.13",
    "2.25",
    "11:30"
  )
  await page(op, "/operator/history", number, "2.25")
  await page(admin, "/admin/requests/" + number, "48.13", "2.25")
  console.log(
    "PASS request, reassignment, collection, saved pricing, actual weights and unpaid recycling denial"
  )
  stage = "exceptions"
  for (const status of ["REJECTED", "REQUESTED", "APPROVED", "SCHEDULED"]) {
    const { requestNumber } = await submit({
      ...booking,
      idempotencyKey: randomUUID(),
    })
    const path = "/admin/requests/" + requestNumber
    const owned = "/customer/requests/" + requestNumber
    if (status === "REJECTED") {
      await call(admin, path + "/reject", 400, { reason: "short" })
      await call(admin, path + "/reject", 200, {
        reason: "Unavailable pickup window.",
      })
      await call(customer, owned + "/cancel", 409, {})
      assert.equal((await call(customer, owned)).status, "REJECTED")
      continue
    }
    if (status !== "REQUESTED") await call(admin, path + "/approve", 200, {})
    if (status === "SCHEDULED")
      await call(admin, path + "/assign", 200, {
        operatorId: op.id,
        ...schedule,
      })
    await call(customer, owned + "/cancel", 200, {})
    await call(customer, owned + "/cancel", 200, {})
    await call(admin, path + "/approve", 409, {})
    assert.equal(
      (await call(customer, owned)).timeline.filter(
        (e) => e.status === "CANCELLED"
      ).length,
      1
    )
  }
  const analytics = await call(admin, "/admin/analytics")
  assert.equal(analytics.overview.totalPickupRequests, 5)
  assert.equal(analytics.requests.outcomes.rejected, 1)
  assert.equal(analytics.requests.outcomes.cancelled, 3)
  assert.equal(analytics.overview.totalVerifiedRevenue, 0)
  console.log(
    "PASS rejection, cancellation at three stages, duplicate cancellation and reporting"
  )
  return { booking, number }
}
async function checkDemo({ admin, customer, op }, { booking, number }) {
  stage = "demo seed"
  console.log("Starting demo verification")
  await promisify(execFile)(process.execPath, ["seed-demo.js"], {
    cwd: server,
    env,
    timeout: 120000,
  })
  const demo = { ...admin, demo: true }
  const owner = await login(
    "demo.customer.01@ecocycle.test",
    env.DEMO_CUSTOMER_PASSWORD,
    "customer"
  )
  const worker = await login(
    "demo.operator.01@ecocycle.test",
    env.DEMO_OPERATOR_PASSWORD,
    "operator"
  )
  const demoCustomerNotices = await call(owner, "/customer/notifications?page=1&pageSize=50")
  const demoOperatorNotices = await call(worker, "/operator/notifications?page=1&pageSize=50")
  const demoAdminNotices = await call(demo, "/admin/notifications?page=1&pageSize=50")
  assert.ok(demoCustomerNotices.notifications.some((item) => item.isDemo && item.relatedRequestNumber === "ECO-DEMO-33"))
  assert.ok(demoOperatorNotices.notifications.some((item) => item.isDemo && item.relatedRequestNumber === "ECO-DEMO-33"))
  assert.ok(demoAdminNotices.notifications.some((item) => item.isDemo && item.relatedRequestNumber === "ECO-DEMO-33"))
  const demoNotificationCount = await notifications.countDocuments({ isDemo: true })
  await promisify(execFile)(process.execPath, ["seed-demo.js"], { cwd: server, env, timeout: 120000 })
  assert.equal(await notifications.countDocuments({ isDemo: true }), demoNotificationCount)
  const paid = "ECO-DEMO-33"
  const request = "/operator/requests/" + paid
  const payment = await payments.findOne({ requestNumber: paid })
  const saved = await requests.findOne({ requestNumber: paid })
  assert.equal(String(payment.requestId), String(saved._id))
  assert.equal(String(payment.customerId), owner.id)
  assert.equal(payment.amount, saved.finalFee)
  assert.equal(saved.paymentStatus, "PAID")
  assert.equal(saved.status, "PAID")
  assert.equal(saved.categories[0].processingStatus, "PROCESSED")
  assert.equal(saved.categories[1].processingStatus, "PENDING")
  const customerPayment = (
    await call(owner, "/customer/payments?search=" + paid)
  ).records[0]
  assert.equal(customerPayment.id, String(payment._id))
  assert.equal(
    (await call(demo, "/admin/payments/" + payment._id)).request.requestNumber,
    paid
  )
  await call(admin, "/admin/payments/" + payment._id, 404)
  await call(customer, "/customer/requests/" + paid, 404)
  await call(op, request, 404)
  await call(worker, "/operator/requests/" + number, 404)
  await call(worker, "/operator/requests/" + number + "/collect", 404, {})
  await call(admin, "/admin/requests/ECO-DEMO-27", 404)
  await call(admin, "/admin/requests/ECO-DEMO-27/schedule", 404, schedule)
  await call(demo, "/admin/requests/ECO-DEMO-26/assign", 400, {
    operatorId: op.id,
    ...schedule,
  })
  await call(demo, "/admin/requests/ECO-DEMO-26/assign", 400, {
    operatorId: String(
      (await users.findOne({ email: "demo.operator.05@ecocycle.test" }))._id
    ),
    ...schedule,
  })
  await call(owner, "/customer/requests", 422, {
    ...booking,
    idempotencyKey: randomUUID(),
  })
  const demoAreas = await call(owner, "/customer/pickup-options")
  const options = await call(owner, "/customer/pickup-options?serviceAreaId=" + demoAreas.serviceAreas[0].id)
  await call(customer, "/customer/requests", 422, {
    ...booking,
    idempotencyKey: randomUUID(),
    serviceAreaId: options.serviceAreas[0].id,
  })
  await call(owner, "/customer/payments/checkout", 404, { requestNumber: paid })
  assert.equal(
    (await call(admin, "/admin/analytics")).overview.totalVerifiedRevenue,
    0
  )
  assert.equal((await call(admin, "/admin/requests")).total, 5)
  assert.equal((await call(demo, "/admin/requests")).total, 35)
  assert.equal((await call(demo, "/admin/payments")).total, 28)
  assert.equal((await call(demo, "/admin/customers")).total, 10)
  assert.equal((await call(demo, "/admin/operators")).total, 5)
  assert.equal((await call(demo, "/admin/categories")).total, 6)
  assert.equal((await call(demo, "/admin/service-areas")).total, 4)
  assert.equal((await call(demo, "/admin/recycling")).total, 56)
  const before = await call(owner, "/customer/recycling-impact")
  const overview = (await call(owner, "/customer/dashboard")).impact
  assert.equal(overview.recyclableWeight, before.summary.recyclableWeight)
  assert.equal(overview.nonRecyclableWeight, before.summary.nonRecyclableWeight)
  assert.equal(overview.processedCategories, before.processedCategories)
  const amount = saved.categories[1].actualWeight
  const split = {
    categoryIndex: 1,
    recyclableWeight: amount - 0.5,
    nonRecyclableWeight: 0.5,
  }
  await call(worker, request + "/recycling", 400, {
    ...split,
    nonRecyclableWeight: 0.49,
  })
  await call(worker, request + "/recycling", 409, {
    ...split,
    categoryIndex: 0,
  })
  assert.equal((await call(worker, request)).status, "PAID")
  const details = await page(worker, request, "DEMO", "Recycling")
  assert.ok(!details.includes('href="tel:'), "Demo phone link")
  const result = await call(worker, request + "/recycling", 200, split)
  assert.equal(result.status, "COMPLETED")
  await call(worker, request + "/recycling", 409, split)
  const after = await call(owner, "/customer/recycling-impact")
  assert.equal(
    after.summary.completedCollections,
    before.summary.completedCollections + 1
  )
  assert.equal(
    after.summary.totalCollectedWeight,
    before.summary.totalCollectedWeight +
      saved.categories.reduce((a, c) => a + c.actualWeight, 0)
  )
  const finalOverview = (await call(owner, "/customer/dashboard")).impact
  assert.equal(finalOverview.recyclableWeight, after.summary.recyclableWeight)
  assert.equal(
    finalOverview.nonRecyclableWeight,
    after.summary.nonRecyclableWeight
  )
  assert.equal(finalOverview.processedCategories, after.processedCategories)
  const completed = await requests.findOne({ requestNumber: paid })
  assert.equal(completed.status, "COMPLETED")
  assert.equal(
    completed.statusHistory.filter((e) => e.status === "COMPLETED").length,
    1
  )
  for (const line of completed.categories) {
    assert.equal(line.processingStatus, "PROCESSED")
    assert.equal(
      Math.round(line.actualWeight * 100),
      Math.round(line.recyclableWeight * 100) +
        Math.round(line.nonRecyclableWeight * 100)
    )
  }
  const customerDetail = await call(owner, "/customer/requests/" + paid)
  const adminDetail = await call(demo, "/admin/requests/" + paid)
  const recycling = await call(demo, "/admin/recycling/" + paid + "/1")
  assert.equal(recycling.breakdownBalanced, true)
  assert.equal(recycling.recyclableWeight, split.recyclableWeight)
  assert.equal(
    customerDetail.categories[1].recyclableWeight,
    split.recyclableWeight
  )
  assert.equal(
    adminDetail.categories[1].nonRecyclableWeight,
    split.nonRecyclableWeight
  )
  assert.equal(customerDetail.payments[0].amount, saved.finalFee)
  assert.equal(
    (await call(worker, "/operator/history?search=" + paid)).records[0].status,
    "COMPLETED"
  )
  const analytics = await call(
    demo,
    "/admin/analytics?period=custom&from=2020-01-01&to=" + date
  )
  const total = (
    await payments
      .find({ isDemo: true, status: "PAID", verifiedAt: { $type: "date" } })
      .toArray()
  ).reduce((s, p) => s + p.amount, 0)
  assert.equal(analytics.overview.totalVerifiedRevenue, total)
  assert.equal(analytics.collections.categoriesProcessed, 50)
  assert.equal(analytics.overview.completedPickupRequests, 25)
  assert.ok(analytics.collections.monthly.length >= 5)
  assert.equal(
    analytics.collections.totalActualWeight,
    (await call(demo, "/admin/recycling")).stats.totalCollectedWeight
  )
  await page(owner, "/dashboard/payment-history", "DEMO", paid)
  await page(owner, "/dashboard/recycling-impact", "DEMO", paid)
  await page(worker, "/operator/recycling?status=COMPLETED", "DEMO", paid)
  await page(demo, "/admin/payments/" + payment._id, paid)
  await page(demo, "/admin/recycling/" + paid + "/1", "DEMO", paid)
  await page(demo, "/admin/analytics", "Demo report")
  console.log(
    "PASS demo isolation, payment links, partial and balanced recycling, completion, history, impact and revenue"
  )
}

async function checkFailures({ customer, other }) {
  stage = "failures"
  await page(
    customer,
    "/dashboard/my-requests",
    "Your requests are temporarily unavailable"
  )
  failureMode = ""
  await page(customer, "/dashboard/my-requests", "Pickup history")
  await auth("sign-out", {}, other.cookie)
  await call(other, "/customer/dashboard", 401)
  const expired = await login(second.email, second.password, "customer")
  const sessionsCollection = db.collection("session")
  const session = await sessionsCollection.findOne(
    { userId: new ObjectId(expired.id) },
    { sort: { createdAt: -1 } }
  )
  await sessionsCollection.updateOne(
    { _id: session._id },
    { $set: { expiresAt: new Date(0) } }
  )
  await call(expired, "/customer/dashboard", 401)
  const response = await fetch(origin + "/dashboard", {
    headers: { cookie: expired.cookie },
    redirect: "manual",
  })
  assert.ok(
    response.status === 307 || (await response.text()).includes("/login")
  )
  console.log(
    "PASS loading, network failure, recovery, logout, expired session"
  )
}

try {
  await client.connect()
  assert.equal((await db.listCollections().toArray()).length, 0)
  console.log("Isolated test database", database)
  await new Promise((resolve, reject) =>
    proxy.once("error", reject).listen(port + 2, "127.0.0.1", resolve)
  )
  start(server, ["index.js"])
  start(process.cwd(), [
    "node_modules/next/dist/bin/next",
    "dev",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ])
  await ready(api + "/ready")
  await ready(origin + "/login")
  if (categoryFlow) {
    stage = "category browser"
    await promisify(execFile)(process.execPath, ["seed-admin.js"], {
      cwd: server, env, timeout: 45000,
    })
    await auth("sign-up/email", first)
    await db.collection("serviceAreas").insertOne({ name: "Test area", active: true, isDemo: false })
    await checkBrowser({
      origin, env, db, date, auth, customer: first,
      setFailureMode: (mode) => { failureMode = mode },
    })
  } else {
    const actors = await checkAccounts()
    const booking = await checkPickup(actors)
    if (!serviceAreasOnly) {
      await checkDemo(actors, booking)
      await checkFailures(actors)
    }
    if (process.env.E2E_BROWSER) {
      stage = "browser"
      await checkBrowser({
        serviceAreasOnly,
        origin,
        env: { ...env, E2E_OPERATOR_PASSWORD: operator.password },
        db,
        date,
        operatorId: actors.op.id,
        auth,
      })
    }
  }
} catch (error) {
  console.error(
    "FAILED",
    stage,
    error.name,
    error.code || "",
    error.name === "AssertionError" ||
      stage.includes("browser") ||
      error.message?.startsWith("Service unavailable")
      ? error.message
      : "",
    error.stack
      ?.split("\n")
      .find((line) => line.includes("verify-workflows.mjs"))
  )
  process.exitCode = 1
} finally {
  await Promise.allSettled(
    sessions.map((actor) => auth("sign-out", {}, actor.cookie))
  )
  proxy.close()
  for (const child of processes) child.kill()
  await client.close()
}
