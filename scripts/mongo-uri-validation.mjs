const mongoUriPattern = /^(mongodb(?:\+srv)?:\/\/)([^/?#]+)\/([^/?#]+)(?:\?[^#]*)?$/i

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
