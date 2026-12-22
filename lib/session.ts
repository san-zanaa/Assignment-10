import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { readRole, type AppRole } from "@/lib/roles"

export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSessionUser>>
>

/**
 * Reads the authenticated user from the Better Auth session cookie. The role
 * always comes from backend session data, never from the client. Session store
 * failures fail closed as signed out.
 */
export async function getSessionUser() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    return session?.user ?? null
  } catch {
    return null
  }
}

export async function getSessionRole(): Promise<AppRole | null> {
  const user = await getSessionUser()
  return user ? readRole(user) : null
}
