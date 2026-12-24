import { redirect } from "next/navigation"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getSessionRole } from "@/lib/session"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PickupRequestPanel } from "@/components/pickup/universal-pickup-request"

export default async function RequestPickupPage() {
  const role = await getSessionRole()
  if (!role) redirect("/login?returnTo=%2Fdashboard%2Frequest-pickup")
  if (role !== "customer") redirect(ROLE_DASHBOARD[role])
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <h1 className="text-2xl font-bold">New pickup request</h1>
          <PickupRequestPanel customerName={user.name} />
        </DashboardShell>
      )}
    </RoleGate>
  )
}
