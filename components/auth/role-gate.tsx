import type { ReactNode } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AccessDeniedState } from "@/components/ui/states"
import { buttonVariants } from "@/components/ui/button"
import { getSessionUser, type SessionUser } from "@/lib/session"
import { readRole, ROLE_DASHBOARD, ROLE_LABEL, type AppRole } from "@/lib/roles"

/**
 * Server-side role guard. Unauthenticated visitors are sent to the sign-in
 * page, and authenticated users only render the role's content when the
 * backend session carries the matching role.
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

  return <>{children(user)}</>
}
