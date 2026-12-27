import assert from "node:assert/strict"
import test from "node:test"
import { parseMongoDatabaseName } from "./mongo-uri-validation.mjs"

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
