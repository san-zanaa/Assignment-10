import type { ReactNode } from "react"
import { isAdminDemo } from "@/lib/admin-data"
import { DashboardData } from "@/components/layout/dashboard-data"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AccessDeniedState } from "@/components/ui/states"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { buttonVariants } from "@/components/ui/button"
import { getSessionUser, type SessionUser } from "@/lib/session"
import { readRole, ROLE_DASHBOARD, ROLE_LABEL, type AppRole } from "@/lib/roles"

/**
 * Server-side role guard. Unauthenticated visitors are sent to the sign-in
 * page, and authenticated users only render the role's content when the
 * backend session carries the matching role. A stored role that is not a
 * known platform role denies access with an error instead of falling back to
 * a dashboard, and offers sign-out rather than a link back to the login page
 * so the denial can never loop.
 */
export async function RoleGate({
  role,
  children,
}: {
  role: AppRole
  children: (user: SessionUser) => ReactNode
}) {
  const user = await getSessionUser()
  if (!user) redirect("/login")

  const userRole = readRole(user)
  if (userRole === null) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16">
        <AccessDeniedState
          title="Account role unavailable"
          description="This account does not have a recognized role, so it cannot open a dashboard. Sign out and use an account with the correct access, or contact an administrator."
          action={<SignOutButton label="Sign out" />}
        />
      </div>
    )
  }
  if (userRole !== role) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16">
        <AccessDeniedState
          title="This dashboard is not for your account"
          description={`Your account is a ${ROLE_LABEL[userRole]} account, so it cannot open the ${ROLE_LABEL[role]} dashboard.`}
          action={
            <Link href={ROLE_DASHBOARD[userRole]} className={buttonVariants()}>
              Go to my dashboard
            </Link>
          }
        />
      </div>
    )
  }

  const demo = role === "admin" ? await isAdminDemo() : user.isDemo === true
  return <DashboardData value={demo}>{children(user)}</DashboardData>
}
