import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardWelcome } from "@/components/auth/dashboard-welcome"

export const metadata: Metadata = {
  title: "Admin dashboard | Smart Waste",
}

export default function AdminDashboardPage() {
  return (
    <RoleGate role="admin">
      {(user) => <DashboardWelcome user={user} role="admin" />}
    </RoleGate>
  )
}
