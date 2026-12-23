import { createAuthClient } from "better-auth/react"

// Single shared client for the Better Auth HTTP API. The browser resolves it
// against the app origin, so no server-only configuration is required.
export const authClient = createAuthClient()