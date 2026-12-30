const mongoUriPattern = /^(mongodb(?:\+srv)?:\/\/)([^/?#]+)\/([^/?#]+)(?:\?[^#]*)?$/i

export function diagnoseMongoUri(value) {
  const isString = typeof value === "string"
  const uri = isString ? value.trim() : ""
  const nonEmptyString = isString && uri.length > 0
  const schemeMatch = /^(mongodb(?:\+srv)?):\/\//i.exec(uri)
  const schemeValid = Boolean(schemeMatch)
  const fragmentPresent = uri.includes("#")
  const queryPresent = uri.includes("?")
  const whitespacePresent = /\s/.test(uri)

  let authority = ""
  let rawPath = ""
  if (schemeMatch) {
    const rest = uri.slice(schemeMatch[0].length)
    const authorityEnd = rest.search(/[/?#]/)
    if (authorityEnd < 0) {
      authority = rest
    } else {
      authority = rest.slice(0, authorityEnd)
      if (rest[authorityEnd] === "/") {
        const pathAndOptions = rest.slice(authorityEnd + 1)
        const pathEnd = pathAndOptions.search(/[?#]/)
        rawPath = pathEnd < 0 ? pathAndOptions : pathAndOptions.slice(0, pathEnd)
      }
    }
  }

  const atCount = [...authority].filter((character) => character === "@").length
  const atIndex = authority.lastIndexOf("@")
  const credentials = atIndex >= 0 ? authority.slice(0, atIndex) : ""
  const hosts = atIndex >= 0 ? authority.slice(atIndex + 1) : authority
  const hostEntries = hosts ? hosts.split(",") : []
  const hostnamePresent = hostEntries.some((host) => host.length > 0)
  const hostEntriesNonempty = hostEntries.length > 0 && hostEntries.every(Boolean)
  const srvHostListValid = schemeMatch?.[1].toLowerCase() !== "mongodb+srv" || !hosts.includes(",")
  const credentialsPresent = atIndex >= 0
  const credentialParts = credentials ? credentials.split(":") : []
  const credentialsStructureValid =
    atCount <= 1 &&
    (!credentialsPresent || (Boolean(credentials) && credentialParts.length <= 2 && Boolean(credentialParts[0])))

  let credentialsPercentEncodingMalformed = false
  if (credentials) {
    try {
      for (const part of credentialParts) decodeURIComponent(part)
    } catch {
      credentialsPercentEncodingMalformed = true
    }
  }

  const pathnameSegmentCount = rawPath ? rawPath.split("/").length : 0
  let pathPercentEncodingMalformed = false
  let decodedPathPresent = false
  let decodedPathForbiddenCharactersPresent = false
  if (rawPath) {
    try {
      const decodedPath = decodeURIComponent(rawPath)
      decodedPathPresent = decodedPath.length > 0
      decodedPathForbiddenCharactersPresent = /[\\/\s]/.test(decodedPath)
    } catch {
      pathPercentEncodingMalformed = true
    }
  }

  const patternMatched = mongoUriPattern.test(uri)
  let firstFailedCondition = null
  if (!nonEmptyString) {
    firstFailedCondition = "non-empty-string"
  } else if (!schemeValid) {
    firstFailedCondition = "supported-scheme"
  } else if (fragmentPresent) {
    firstFailedCondition = "fragment-absent"
  } else if (!authority) {
    firstFailedCondition = "authority-present"
  } else if (!hostnamePresent) {
    firstFailedCondition = "hostname-present"
  } else if (pathnameSegmentCount === 0) {
    firstFailedCondition = "pathname-present"
  } else if (pathnameSegmentCount !== 1) {
    firstFailedCondition = "one-path-segment"
  } else if (!patternMatched) {
    firstFailedCondition = "uri-shape"
  } else if (whitespacePresent) {
    firstFailedCondition = "whitespace-absent"
  } else if (!credentialsStructureValid) {
    firstFailedCondition = "credentials-structure"
  } else if (!srvHostListValid) {
    firstFailedCondition = "srv-single-host"
  } else if (!hostEntriesNonempty) {
    firstFailedCondition = "nonempty-host-entries"
  } else if (credentialsPercentEncodingMalformed) {
    firstFailedCondition = "credentials-percent-encoding"
  } else if (pathPercentEncodingMalformed) {
    firstFailedCondition = "path-percent-encoding"
  } else if (!decodedPathPresent) {
    firstFailedCondition = "decoded-path-present"
  } else if (decodedPathForbiddenCharactersPresent) {
    firstFailedCondition = "decoded-path-safe-characters"
  }

  return {
    schemeValid,
    authorityPresent: Boolean(authority),
    hostnamePresent,
    hostEntryCount: hostEntries.length,
    hostEntriesNonempty,
    srvHostListValid,
    credentialsPresent,
    credentialsStructureValid,
    credentialsPercentEncodingMalformed,
    pathnamePresent: pathnameSegmentCount > 0,
    pathnameSegmentCount,
    queryPresent,
    fragmentPresent,
    whitespacePresent,
    pathPercentEncodingMalformed,
    decodedPathPresent,
    decodedPathForbiddenCharactersPresent,
    firstFailedCondition,
  }
}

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
  const name = parseMongoDatabaseName(uri)
  if (!name) {
    throw new Error("MongoDB URI must use mongodb:// or mongodb+srv:// and include one database path segment.")
  }
  if (name !== "waste") {
    throw new Error("Production MongoDB configuration must select the waste database.")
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
  } else if (env.NODE_ENV === "development" && !demo && !["waste", "waste-collect"].includes(name)) {
    throw new Error("Local Better Auth requires an approved development database.")
  }
  return uri
}
