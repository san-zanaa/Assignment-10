import assert from "node:assert/strict"
import test from "node:test"
import { diagnoseMongoUri, parseMongoDatabaseName, resolveAuthMongoUri, resolveMongoUri } from "./mongo-uri-validation.mjs"

test("local auth requires an explicit database and only permits an opted-in demo", () => {
  const env = { NODE_ENV: "development", MONGODB_URI: "mongodb://db.example/waste-collect" }
  assert.equal(resolveAuthMongoUri(env), env.MONGODB_URI)
  assert.equal(resolveAuthMongoUri({ ...env, MONGODB_URI: "mongodb://db.example/waste" }), "mongodb://db.example/waste")
  assert.throws(() => resolveAuthMongoUri({ ...env, MONGODB_URI: "" }), /server-only MONGODB_URI/)
  for (const path of ["", "test", "ecocycle_local_demo", "other"]) {
    assert.throws(() => resolveAuthMongoUri({ ...env, MONGODB_URI: "mongodb://db.example/" + path }))
  }
  const demo = { ...env, MONGODB_URI: "mongodb://db.example/ecocycle_local_demo", DEMO_DATABASE_NAME: "ecocycle_local_demo" }
  assert.equal(resolveAuthMongoUri(demo), demo.MONGODB_URI)
  assert.throws(() => resolveAuthMongoUri({ ...demo, MONGODB_URI: env.MONGODB_URI }), /DEMO_DATABASE_NAME/)
  const workflow = { ...env, MONGODB_URI: "mongodb://db.example/ecocycle_e2e_example", DEMO_DATABASE_NAME: "ecocycle_e2e_example" }
  assert.equal(resolveAuthMongoUri(workflow), workflow.MONGODB_URI)
  assert.throws(() => resolveAuthMongoUri({ ...workflow, NODE_ENV: "production" }), /must select the waste database/)
})

test("test is available exclusively to the local development origins", () => {
  const local = {
    NODE_ENV: "development",
    MONGODB_URI: "mongodb://db.example/test",
    BETTER_AUTH_URL: "http://localhost:3000",
    NEXT_PUBLIC_API_URL: "http://localhost:5000",
  }
  assert.equal(resolveAuthMongoUri(local), local.MONGODB_URI)
  for (const override of [
    { NODE_ENV: "production" }, { NODE_ENV: "test" }, { NODE_ENV: undefined },
    { VERCEL: "1" }, { DEMO_DATABASE_NAME: "test" },
    { BETTER_AUTH_URL: "https://example.org" }, { API_URL: "https://api.example.org" },
  ]) {
    assert.throws(() => resolveAuthMongoUri({ ...local, ...override }))
  }
})

test("production selects /waste with either variable and rejects conflicting values", () => {
  const uri = "mongodb+srv://user:p%40ss@cluster.example/waste?retryWrites=true&w=majority"
  const env = { NODE_ENV: "production", MONGODB_URI: uri }
  assert.equal(resolveMongoUri(env), uri)
  assert.equal(resolveAuthMongoUri(env), uri)
  assert.equal(resolveMongoUri({ NODE_ENV: "production", MONGODB_URL: uri }), uri)
  assert.equal(resolveMongoUri({ ...env, MONGODB_URL: uri }), uri)
  assert.throws(
    () => resolveMongoUri({ ...env, MONGODB_URL: "mongodb://db.example/waste" }),
    { message: "MONGODB_URI and MONGODB_URL must match when both are configured." }
  )
})

test("production decodes only the database path and ignores query database names", () => {
  for (const uri of [
    "mongodb://user:p%2Fss@db-a.example,db-b.example/%77aste?authSource=admin&retryWrites=true",
    "mongodb+srv://user:p%40ss@cluster.example/waste?authSource=admin&appName=test",
  ]) {
    assert.equal(parseMongoDatabaseName(uri), "waste")
    assert.equal(resolveMongoUri({ MONGODB_URI: uri }, "production"), uri)
  }
  for (const database of ["test", "ecocycle_local_demo", "waste-collect", "other"]) {
    const uri = `mongodb://db.example/${database}?authSource=waste&appName=waste`
    assert.equal(parseMongoDatabaseName(uri), database)
    assert.throws(() => resolveMongoUri({ MONGODB_URI: uri }, "production"), /must select the waste database/)
  }
})

test("production never silently prefers one of two conflicting MongoDB variables", () => {
  const good = "mongodb://db.example/waste?authSource=admin"
  const bad = "mongodb://db.example/test?authSource=admin"
  assert.throws(() => resolveMongoUri({ MONGODB_URI: good, MONGODB_URL: bad }, "production"), /must match/)
  assert.throws(() => resolveMongoUri({ MONGODB_URI: bad, MONGODB_URL: good }, "production"), /must match/)
  assert.equal(resolveMongoUri({ MONGODB_URI: " ", MONGODB_URL: good }, "production"), good)
})

test("production accepts only the exact waste database, including in Better Auth", () => {
  for (const path of ["", "?authSource=waste", "test", "%74est", "ecocycle_local_demo",
    "ecocycle_demo_qa", "ECOCYCLE_E2E_42", "ecocycle%5Frequests_test_1", "waste-collect",
    "other", "WASTE", "waste/extra"]) {
    const env = { NODE_ENV: "production", MONGODB_URI: "mongodb://db.example/" + path }
    assert.throws(
      () => resolveMongoUri(env),
      /database path segment|must select the waste database/
    )
    assert.throws(() => resolveAuthMongoUri(env), /database path segment|must select the waste database/)
  }
  assert.equal(resolveMongoUri({ MONGODB_URI: "mongodb://db.example/test" }, "development"), "mongodb://db.example/test")
  assert.equal(resolveMongoUri({ MONGODB_URI: "mongodb://db.example/ecocycle_e2e_example" }, "test"), "mongodb://db.example/ecocycle_e2e_example")
})

test("accepts standard MongoDB URI forms and URL-encoded credentials without connecting", () => {
  assert.equal(parseMongoDatabaseName("mongodb://db.example:27017/ecocycle_prod?retryWrites=true"), "ecocycle_prod")
  assert.equal(parseMongoDatabaseName("mongodb://user%40name:p%2Fss%3Aword@db.example/ecocycle_prod?authSource=admin"), "ecocycle_prod")
  assert.equal(parseMongoDatabaseName("mongodb+srv://user:p%23ss@cluster.example/ecocycle_prod?retryWrites=true"), "ecocycle_prod")
  assert.equal(parseMongoDatabaseName("mongodb://db-a.example,db-b.example/ecocycle_prod"), "ecocycle_prod")
})

test("rejects missing paths, malformed escapes, ambiguous hosts, and unsafe names", () => {
  for (const uri of [
    "",
    "not-a-mongodb-uri",
    "mongodb://db.example",
    "mongodb://db.example/",
    "mongodb://db.example/prod/extra",
    "mongodb://user%ZZ:pass@db.example/prod",
    "mongodb://user:pass@@db.example/prod",
    "mongodb+srv://db-a.example,db-b.example/prod",
    "mongodb://db.example/%2F",
  ]) {
    assert.equal(parseMongoDatabaseName(uri), null, "invalid Mongo URI must fail closed")
  }
})

test("safe URI diagnostics report parser checks without including URI content", () => {
  const markers = ["diagnostic-user-marker", "diagnostic-password-marker", "diagnostic-host-marker", "diagnostic-path-marker"]
  const uri = `mongodb+srv://${markers[0]}:${markers[1]}@${markers[2]}/${markers[3]}?retryWrites=true`
  const diagnostic = diagnoseMongoUri(uri)
  const serialized = JSON.stringify(diagnostic)

  assert.equal(diagnostic.schemeValid, true)
  assert.equal(diagnostic.hostnamePresent, true)
  assert.equal(diagnostic.credentialsStructureValid, true)
  assert.equal(diagnostic.pathnamePresent, true)
  assert.equal(diagnostic.pathnameSegmentCount, 1)
  assert.equal(diagnostic.queryPresent, true)
  assert.equal(diagnostic.fragmentPresent, false)
  assert.equal(diagnostic.firstFailedCondition, null)
  for (const marker of markers) assert.equal(serialized.includes(marker), false)
})

test("safe URI diagnostics identify the first failed parser condition", () => {
  const cases = [
    ["", "non-empty-string"],
    ["unsupported://host.example/waste", "supported-scheme"],
    ["mongodb://host.example", "pathname-present"],
    ["mongodb://host.example/waste/extra", "one-path-segment"],
    ["mongodb://host.example/waste#fragment-marker", "fragment-absent"],
    ["mongodb://host.example/waste?option=has space", "whitespace-absent"],
    ["mongodb+srv://host-a.example,host-b.example/waste", "srv-single-host"],
    ["mongodb://host-a.example,,host-b.example/waste", "nonempty-host-entries"],
    ["mongodb://user:pass:extra@host.example/waste", "credentials-structure"],
    ["mongodb://user%ZZ:pass@host.example/waste", "credentials-percent-encoding"],
    ["mongodb://host.example/%ZZ", "path-percent-encoding"],
    ["mongodb://host.example/%2F", "decoded-path-safe-characters"],
  ]

  for (const [uri, firstFailedCondition] of cases) {
    assert.equal(diagnoseMongoUri(uri).firstFailedCondition, firstFailedCondition)
  }
})
