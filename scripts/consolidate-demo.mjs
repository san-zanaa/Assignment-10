import { MongoClient, ObjectId, BSON } from "mongodb"
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

// This one-off migration is intentionally scoped to the audited databases.
const sources = ["ecocycle_local_demo", "test", "ecocycle_demo_20261226_365bd0b5"]
const destination = "waste"
const mode = process.argv[2] || "plan"
if (!["plan", "backup", "migrate"].includes(mode)) throw new Error("Use plan, backup or migrate")
const env = await readFile(".env", "utf8")
const match = env.match(/^\s*MONGODB_URI\s*=\s*(.+)\s*$/m)
if (!match) throw new Error("Missing local MongoDB configuration")
const uri = match[1].trim().replace(/^["']|["']$/g, "")
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
const id = value => String(value)
const key = value => String(value ?? "").trim().toLowerCase()
const digest = data => createHash("sha256").update(data).digest("hex")
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]))
  return value
}
const docDigest = doc => digest(JSON.stringify(canonical(JSON.parse(BSON.EJSON.stringify(doc, { relaxed: false })))))
const requireCondition = (value, message) => { if (!value) throw new Error(message) }
const counts = obj => Object.fromEntries(Object.entries(obj).map(([name, rows]) => [name, rows.length]))

async function snapshot(db) {
  const collections = (await db.listCollections().toArray()).sort((a, b) => a.name.localeCompare(b.name))
  const result = []
  for (const info of collections) {
    requireCondition(info.type === "collection", "Backup cannot safely capture a non-collection namespace")
    const col = db.collection(info.name)
    const documents = await col.find().sort({ _id: 1 }).toArray()
    result.push({ info, indexes: await col.indexes(), documents })
  }
  return { database: destination, collections: result }
}

function snapshotDigest(snap) {
  return digest(BSON.EJSON.stringify(snap, { relaxed: false }))
}

function replaceRefs(value, mapping) {
  if (value instanceof ObjectId) return mapping.get(id(value)) ?? value
  if (typeof value === "string") {
    const replacement = mapping.get(value)
    return replacement ? id(replacement) : value
  }
  if (value instanceof Date || value === null || typeof value !== "object") return value
  if (Array.isArray(value)) return value.map(item => replaceRefs(item, mapping))
  if (value._bsontype) return value
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceRefs(v, mapping)]))
}

async function buildPlan() {
  const raw = []
  for (const name of sources) {
    const db = client.db(name)
    // listCollections verifies that a source is accessible rather than silently missing.
    const names = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name))
    for (const required of ["user", "account", "categories", "serviceAreas", "collectionRequests", "payments", "notifications"])
      requireCondition(names.has(required), `${name} lacks ${required}`)
    const docs = {}
    for (const col of ["user", "account", "categories", "serviceAreas", "collectionRequests", "payments", "notifications"])
      docs[col] = await db.collection(col).find().toArray()
    raw.push(docs)
  }
  const output = Object.fromEntries(["user", "account", "categories", "serviceAreas", "collectionRequests", "payments", "notifications"].map(n => [n, []]))
  const maps = sources.map(() => new Map())
  const indexes = Object.fromEntries(Object.keys(output).map(n => [n, new Map()]))
  const stats = sources.map(name => ({ source: name, eligible: {}, selected: {}, duplicate: {} }))
  const bump = (i, type, col) => { stats[i][type][col] = (stats[i][type][col] ?? 0) + 1 }
  function put(i, col, doc, natural, replace = false) {
    requireCondition(natural, `Missing natural key for ${sources[i]}.${col}`)
    bump(i, "eligible", col)
    const index = indexes[col]
    const existing = index.get(natural)
    if (existing !== undefined) {
      bump(i, "duplicate", col)
      maps[i].set(id(doc._id), output[col][existing]._id)
      if (replace) {
        const canonical = output[col][existing]._id
        output[col][existing] = { ...replaceRefs(doc, maps[i]), _id: canonical }
      }
      return
    }
    const transformed = replaceRefs(doc, maps[i])
    index.set(natural, output[col].length)
    output[col].push(transformed)
    maps[i].set(id(doc._id), transformed._id)
    bump(i, "selected", col)
  }
  for (let i = 0; i < sources.length; i++) {
    const users = raw[i].user.filter(u => u.isDemo === true || u.role === "admin" || (i === 1 && !u.role && raw[0].user.some(a => a.role === "admin" && key(a.email) === key(u.email))))
    requireCondition(users.filter(u => u.isDemo === true).length === 15, `Unexpected demo users in ${sources[i]}`)
    requireCondition(users.length === 16, `Unexpected admin dependencies in ${sources[i]}`)
    for (const u of users) put(i, "user", u, key(u.email))
  }
  // Only the authorized local-demo credentials are migrated; never sessions, tokens, or the other Admin credential.
  const localUsers = new Map(raw[0].user.map(u => [id(u._id), u]))
  for (const account of raw[0].account) {
    const user = localUsers.get(id(account.userId))
    requireCondition(user && (user.isDemo === true || user.role === "admin"), "Unexpected credential owner")
    requireCondition(account.providerId === "credential" && typeof account.password === "string" && account.password.length > 0, "Unexpected credential type")
    put(0, "account", account, `${id(account.userId)}:${account.providerId}`)
  }
  requireCondition(output.account.length === 16, "Expected exactly 16 local-demo credentials")
  for (const col of ["categories", "serviceAreas"]) {
    for (let i = 0; i < sources.length; i++) for (const doc of raw[i][col].filter(d => d.isDemo === true))
      put(i, col, doc, key(doc.nameKey || doc.name))
  }
  for (let i = 0; i < sources.length; i++) for (const doc of raw[i].collectionRequests.filter(d => d.isDemo === true))
    put(i, "collectionRequests", doc, key(doc.requestNumber), i === 1 && doc.paymentStatus === "PAID")
  for (let i = 0; i < sources.length; i++) for (const doc of raw[i].payments.filter(d => d.isDemo === true))
    put(i, "payments", doc, key(doc.demoKey || doc.requestNumber), i === 1 && doc.status === "PAID")
  for (let i = 0; i < sources.length; i++) for (const doc of raw[i].notifications.filter(d => d.isDemo === true)) {
    const mapped = replaceRefs(doc, maps[i])
    // Compare recipient, request and message; preserve separate notifications within a source.
    const signature = JSON.stringify([id(mapped.recipientId), id(mapped.relatedRequestId), mapped.type, mapped.title, mapped.message])
    put(i, "notifications", doc, signature)
  }
  const allMappings = new Map(maps.flatMap(map => [...map]))
  for (const name of Object.keys(output)) output[name] = output[name].map(doc => replaceRefs(doc, allMappings))
  const sets = Object.fromEntries(["user", "categories", "serviceAreas", "collectionRequests"].map(n => [n, new Set(output[n].map(x => id(x._id)))]))
  const check = (set, value, label) => { if (value != null) requireCondition(sets[set].has(id(value)), `Unresolved ${label}`) }
  for (const a of output.account) check("user", a.userId, "credential owner")
  for (const a of output.serviceAreas) check("serviceAreas", a.parentId, "area parent")
  for (const r of output.collectionRequests) {
    check("user", r.customerId, "customer"); check("user", r.operator?.id, "operator"); check("serviceAreas", r.pickup?.serviceAreaId, "area")
    for (const line of r.categories ?? []) { check("categories", line.categoryId, "category"); check("user", line.processedBy, "processor") }
    for (const event of r.statusHistory ?? []) check("user", event.actorId, "status actor")
  }
  for (const p of output.payments) { check("user", p.customerId, "payment customer"); check("collectionRequests", p.requestId, "payment request") }
  for (const n of output.notifications) { check("user", n.recipientId, "notification recipient"); check("collectionRequests", n.relatedRequestId, "notification request") }
  const requests = new Map(output.collectionRequests.map(r => [id(r._id), r]))
  for (const p of output.payments) {
    const r = requests.get(id(p.requestId))
    requireCondition(r && p.status === r.paymentStatus && p.amount === r.finalFee && id(p.customerId) === id(r.customerId), "Payment/request mismatch")
  }
  return { output, stats }
}

try {
  await client.connect()
  const db = client.db(destination)
  requireCondition(db.databaseName === "waste", "Wrong destination")
  const { output, stats } = await buildPlan()
  console.log(JSON.stringify({ sourceCounts: stats, destinationPlan: counts(output), paidPayments: output.payments.filter(p => p.status === "PAID").length }, null, 2))
  if (mode === "backup") {
    const first = await snapshot(db)
    const bytes = BSON.serialize(first, { ignoreUndefined: false })
    const directory = path.resolve(".env.waste-backups")
    await mkdir(directory, { recursive: true })
    const filename = path.join(directory, `waste-${Date.now()}.bson`)
    await writeFile(filename, bytes, { flag: "wx", mode: 0o600 })
    const restored = BSON.deserialize(await readFile(filename))
    requireCondition(snapshotDigest(first) === snapshotDigest(restored), "Backup round-trip mismatch")
    const second = await snapshot(db)
    requireCondition(snapshotDigest(first) === snapshotDigest(second), "Destination changed during backup; retry")
    const manifest = { filename: path.basename(filename), sha256: digest(bytes), snapshotHash: snapshotDigest(first), counts: Object.fromEntries(first.collections.map(c => [c.info.name, c.documents.length])) }
    await writeFile(`${filename}.json`, JSON.stringify(manifest, null, 2), { flag: "wx", mode: 0o600 })
    console.log("Verified backup " + JSON.stringify(manifest))
  }
  if (mode === "migrate") {
    const backupFile = process.argv[3]
    requireCondition(backupFile && path.resolve(backupFile).startsWith(path.resolve(".env.waste-backups") + path.sep), "Pass a verified local backup file")
    const bytes = await readFile(backupFile)
    const manifest = JSON.parse(await readFile(`${backupFile}.json`, "utf8"))
    requireCondition(digest(bytes) === manifest.sha256, "Backup checksum mismatch")
    requireCondition(snapshotDigest(BSON.deserialize(bytes)) === manifest.snapshotHash, "Backup content mismatch")
    // A fresh backup is required before the first run; a full matching migration may be rechecked safely.
    let found = 0
    const total = Object.values(output).reduce((n, docs) => n + docs.length, 0)
    for (const [name, docs] of Object.entries(output)) {
      const collection = db.collection(name)
      const existingDocs = await collection.find({ _id: { $in: docs.map(d => d._id) } }).toArray()
      const existingById = new Map(existingDocs.map(doc => [id(doc._id), doc]))
      for (const doc of docs) {
        const existing = existingById.get(id(doc._id))
        requireCondition(!existing || docDigest(existing) === docDigest(doc), `Destination conflict in ${name}`)
        if (existing) found++
      }
    }
    if (found === 0) requireCondition(snapshotDigest(await snapshot(db)) === manifest.snapshotHash, "Destination changed since backup; create a new backup")
    else requireCondition(found === total, "Partial migration detected; inspect before retrying")
    const session = client.startSession()
    try {
      await session.withTransaction(async () => {
        for (const [name, docs] of Object.entries(output)) {
          if (!docs.length) continue
          await db.collection(name).bulkWrite(docs.map(doc => ({ updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } })), { session, ordered: true })
        }
      })
    } finally { await session.endSession() }
    for (const [name, docs] of Object.entries(output)) {
      const existing = await db.collection(name).find({ _id: { $in: docs.map(d => d._id) } }).toArray()
      const byId = new Map(existing.map(doc => [id(doc._id), doc]))
      for (const doc of docs) requireCondition(byId.has(id(doc._id)) && docDigest(byId.get(id(doc._id))) === docDigest(doc), `Post-write verification failed in ${name}`)
    }
    console.log("Migration and read-back verification succeeded")
  }
} catch (error) {
  console.error(`Consolidation stopped: ${error.message}`)
  process.exitCode = 1
} finally {
  await client.close()
}
