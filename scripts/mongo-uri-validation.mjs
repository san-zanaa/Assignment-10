const mongoUriPattern = /^(mongodb(?:\+srv)?:\/\/)([^/?#]+)\/([^/?#]+)(?:\?[^#]*)?$/i
const nonProductionDatabase = /^ecocycle_(?:local_demo|demo|e2e|requests_test)(?:_|$)/

export function parseMongoDatabaseName(value) {
  if (typeof value !== "string" || !value.trim()) return null
  const uri = value.trim()
  const match = mongoUriPattern.exec(uri)
  if (!match || /\s/.test(uri)) return null

  const [, scheme, authority, encodedDatabase] = match
  const atCount = [...authority].filter((character) => character === "@").length
  const atIndex = authority.lastIndexOf("@")
  const credentials = atIndex >= 0 ? authority.slice(0, atIndex) : ""
  const hosts = atIndex >= 0 ? authority.slice(atIndex + 1) : authority
  if (!hosts || atCount > 1 || (atIndex >= 0 && !credentials)) return null
  if (scheme.toLowerCase() === "mongodb+srv://" && hosts.includes(",")) return null
  if (hosts.split(",").some((host) => !host)) return null

  try {
    if (credentials) {
      const parts = credentials.split(":")
      if (parts.length > 2 || !parts[0]) return null
      for (const part of parts) decodeURIComponent(part)
    }
    const databaseName = decodeURIComponent(encodedDatabase)
    if (!databaseName || /[\\/\s]/.test(databaseName)) return null
    return databaseName
  } catch {
    return null
  }
}

export function resolveMongoUri(env, nodeEnv = env.NODE_ENV) {
  const primary = env.MONGODB_URI?.trim()
  const legacy = env.MONGODB_URL?.trim()
  const uri = primary || legacy
  if (nodeEnv !== "production") return uri

  if (primary && legacy && primary !== legacy) {
    throw new Error("MONGODB_URI and MONGODB_URL must match when both are configured.")
  }
  const name = parseMongoDatabaseName(uri)?.toLowerCase()
  if (!name) {
    throw new Error("MongoDB URI must use mongodb:// or mongodb+srv:// and include one database path segment.")
  }
  if (name === "test" || nonProductionDatabase.test(name)) {
    throw new Error("MONGODB_URI must select a dedicated production database, not a test or demo database.")
  }
  return uri
}

export function resolveAuthMongoUri(env) {
  const uri = resolveMongoUri(env)
  if (!uri) {
    throw new Error("Set server-only MONGODB_URI in the frontend environment for Better Auth. Check for empty overrides in the shell and .env.local.")
  }
  const name = parseMongoDatabaseName(uri)
  if (!name) {
    throw new Error("Better Auth requires an explicit MongoDB database name in MONGODB_URI.")
  }
  const demo = env.DEMO_DATABASE_NAME?.trim()
  if (demo && name !== demo) {
    throw new Error("Authentication database does not match DEMO_DATABASE_NAME.")
  }
  if (name.toLowerCase() === "test") {
    if (name !== "test" || env.NODE_ENV !== "development" || demo || env.VERCEL ||
      env.BETTER_AUTH_URL !== "http://localhost:3000" ||
      env.NEXT_PUBLIC_API_URL !== "http://localhost:5000" ||
      (env.API_URL && env.API_URL !== "http://localhost:5000")) {
      throw new Error("The test database is restricted to local development.")
    }
  } else if (env.NODE_ENV === "development" && !demo && name !== "waste-collect") {
    throw new Error("Local Better Auth requires an approved development database.")
  }
  return uri
}
