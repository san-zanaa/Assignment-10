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
