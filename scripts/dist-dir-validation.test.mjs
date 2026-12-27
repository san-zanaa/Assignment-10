import assert from "node:assert/strict"
import test from "node:test"
import { validateDistDir } from "./dist-dir-validation.mjs"

test("accepts project-local build directories used by the app", () => {
  for (const value of [".next", ".next-demo", ".next-local-demo", "build/next"]) {
    assert.equal(validateDistDir(value, "C:/project"), value)
  }
})

test("rejects absolute, traversal, and reserved public/static paths", () => {
  for (const value of ["", "../outside", "public", "public/build", "static", "build/../public", "C:/outside", "/tmp/outside"]) {
    assert.throws(() => validateDistDir(value, "C:/project"), /NEXT_DIST_DIR/)
  }
})
