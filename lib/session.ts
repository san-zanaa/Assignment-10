import { headers } from "next/headers"
import { getAuth, getAccountRole } from "@/lib/auth"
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
    const session = await getAuth().api.getSession({ headers: await headers() })
    if (!session?.user) return null
    return { ...session.user, role: await getAccountRole(session.user.id) }
  } catch {
    return null
  }
}

export async function getSessionRole(): Promise<AppRole | null> {
  const user = await getSessionUser()
  return user ? readRole(user) : null
}
