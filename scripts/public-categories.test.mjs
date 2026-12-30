import assert from "node:assert/strict"
import test from "node:test"
import { registerHooks, stripTypeScriptTypes } from "node:module"
import { readFileSync } from "node:fs"

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/lib/api-base")
      return next(new URL("../lib/api-base.ts", import.meta.url).href, context)
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.endsWith("/lib/api-base.ts"))
      return {
        format: "module", shortCircuit: true,
        source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), { mode: "transform" }),
      }
    return next(url, context)
  },
})

test("catalog distinguishes outage, bad payload, empty results and recovery", async t => {
  const { getPublicCategories } = await import("../lib/public-categories.ts")
  const category = { id: "1", name: "Plastic", isDemo: false, pricePerKg: 2 }
  const replies = [
    new Response(null, { status: 503 }),
    Response.json({ success: true, data: [{ ...category, pricePerKg: -1 }] }),
    Response.json({ success: true, data: [] }),
    Response.json({ success: true, data: [category] }),
  ]
  t.mock.method(globalThis, "fetch", () => replies.shift())
  await assert.rejects(getPublicCategories(), /unavailable/)
  await assert.rejects(getPublicCategories(), { name: "ZodError" })
  assert.deepEqual((await getPublicCategories()).categories, [])
  assert.equal((await getPublicCategories()).categories[0].pricePerKg, 2)
})
