import assert from "node:assert/strict"
import test from "node:test"
import { parseMongoDatabaseName, resolveMongoUri } from "./mongo-uri-validation.mjs"

test("production selects /waste with either variable and rejects conflicting values", () => {
  const uri = "mongodb+srv://user:p%40ss@cluster.example/waste?retryWrites=true&w=majority"
  const env = { NODE_ENV: "production", MONGODB_URI: uri }
  assert.equal(resolveMongoUri(env), uri)
  assert.equal(resolveMongoUri({ NODE_ENV: "production", MONGODB_URL: uri }), uri)
  assert.equal(resolveMongoUri({ ...env, MONGODB_URL: uri }), uri)
  assert.throws(
    () => resolveMongoUri({ ...env, MONGODB_URL: "mongodb://db.example/waste" }),
    { message: "MONGODB_URI and MONGODB_URL must match when both are configured." }
  )
})

test("production rejects default, demo and test databases even when encoded", () => {
  for (const path of ["", "?authSource=waste", "test", "%74est", "ecocycle_local_demo",
    "ecocycle_demo_qa", "ECOCYCLE_E2E_42", "ecocycle%5Frequests_test_1", "waste/extra"]) {
    assert.throws(
      () => resolveMongoUri({ MONGODB_URI: "mongodb://db.example/" + path }, "production"),
      /database path segment|dedicated production database/
    )
  }
  assert.equal(resolveMongoUri({ MONGODB_URI: "mongodb://db.example/test" }, "development"), "mongodb://db.example/test")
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
