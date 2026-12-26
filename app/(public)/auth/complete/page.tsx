import { redirect } from "next/navigation"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getSessionRole } from "@/lib/session"
import { safePostAuthPath } from "@/lib/auth-return"

export default async function AuthCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>
}) {
  const [query, role] = await Promise.all([searchParams, getSessionRole()])
  if (!role) redirect("/login?error=google")

  const returnTo = safePostAuthPath(query.returnTo)
  redirect(role === "customer" && returnTo ? returnTo : ROLE_DASHBOARD[role])
}
