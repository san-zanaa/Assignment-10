const readableCollections = new Set(["user", "account", "session", "jwks"])

export function localAuthDatabase(db, getRequest) {
  return new Proxy(db, {
    get(target, property) {
      if (property !== "collection") throw new Error("Restricted authentication database.")
      return name => {
        if (name === "verification" || name === "rateLimit") {
          return { createIndex: async () => "existing-index-only" }
        }
        if (!readableCollections.has(name)) throw new Error("Restricted authentication collection.")
        const collection = target.collection(name)
        const allowed = (...operations) => operations.includes(getRequest()?.stage)
        const deny = () => { throw new Error("Restricted authentication operation.") }
        return {
          createIndex: async () => "existing-index-only",
          aggregate(pipeline, options) {
            if (pipeline.some(stage => "$out" in stage || "$merge" in stage ||
              ("$lookup" in stage && !readableCollections.has(stage.$lookup.from)))) deny()
            return collection.aggregate(pipeline, options)
          },
          insertOne(document, options) {
            const signingUp = allowed("POST /api/auth/sign-up/email")
            if (signingUp && (!options?.session || !options.session.inTransaction())) deny()
            if (signingUp && name === "user" &&
              (document.role !== "customer" || document.emailVerified !== false ||
                document.active !== true || document.isDemo === true)) deny()
            if (signingUp && name === "account" &&
              (document.providerId !== "credential" || String(document.userId) !== String(document.accountId))) deny()
            if (!(name === "session" && allowed("POST /api/auth/sign-in/email")) &&
              !(signingUp && (name === "user" || name === "account"))) deny()
            return collection.insertOne(document, options)
          },
          findOneAndUpdate(filter, update, options) {
            if (name === "session") {
              const values = update.$set
              if (!values || Object.keys(update).length !== 1 ||
                Object.keys(values).some(key => !["expiresAt", "updatedAt"].includes(key))) deny()
            } else if (name === "user") {
              const values = update.$set
              if (!allowed("GET /api/auth/verify-email") || !values ||
                Object.keys(update).length !== 1 || values.emailVerified !== true ||
                Object.keys(values).some(key => !["emailVerified", "updatedAt"].includes(key))) deny()
            } else deny()
            return collection.findOneAndUpdate(filter, update, options)
          },
          deleteOne(filter, options) {
            if (name !== "session" || !allowed("POST /api/auth/sign-out", "GET /api/auth/get-session", "GET /api/auth/token")) deny()
            return collection.deleteOne(filter, options)
          },
        }
      }
    },
  })
}
