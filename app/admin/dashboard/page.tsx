import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { AdminOverview } from "@/components/admin/admin-overview"

export const metadata: Metadata = {
  title: "Admin dashboard | Smart Waste",
}

export default function AdminDashboardPage() {
  return (
    <RoleGate role="admin">
      {(user) => (
        <DashboardShell name={user.name} role="admin">
          <AdminOverview name={user.name} />
        </DashboardShell>
      )}
    </RoleGate>
  )
}
