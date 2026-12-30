import assert from "node:assert/strict"
import test from "node:test"
import { registerHooks } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") {
      return { url: "data:text/javascript,export%20function%20after()%7B%7D", shortCircuit: true }
    }
    if (specifier.startsWith("@/")) {
      const file = specifier.slice(2)
      return next(pathToFileURL(resolve(file + (file.endsWith(".mjs") ? "" : ".ts"))).href, context)
    }
    return next(specifier, context)
  },
})

test("local MongoDB configuration changes replace stale clients; production fails closed", async () => {
  const oldEnv = { ...process.env }
  let retired = false
  try {
    Object.assign(process.env, {
      NODE_ENV: "development",
      MONGODB_URI: "mongodb://localhost/waste",
      BETTER_AUTH_URL: "http://localhost:3000",
      NEXT_PUBLIC_API_URL: "http://localhost:5000",
    })
    delete process.env.DEMO_DATABASE_NAME
    globalThis.__ecocycleAuthMongo = {
      uri: "mongodb://localhost/waste-collect",
      client: { async close() { retired = true } },
      connectionState: "connected",
    }
    const auth = await import("../lib/auth.ts")
    assert.equal(auth.isReadOnlyAuthDatabase(), false)
    assert.equal(retired, true)
    assert.equal(globalThis.__ecocycleAuthMongo.client.db().databaseName, "waste")
    assert.equal(auth.getAuthDatabaseStatus(), "disconnected")
    process.env.NODE_ENV = "production"
    process.env.MONGODB_URI = "mongodb://another-host/waste"
    assert.throws(() => auth.isReadOnlyAuthDatabase(), /configuration changed/)
    await globalThis.__ecocycleAuthMongo.client.close()
  } finally {
    delete globalThis.__ecocycleAuthMongo
    process.env = oldEnv
  }
})
