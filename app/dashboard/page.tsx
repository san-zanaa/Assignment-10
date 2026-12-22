import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardWelcome } from "@/components/auth/dashboard-welcome"

export const metadata: Metadata = {
  title: "Customer dashboard | Smart Waste",
}

export default function CustomerDashboardPage() {
  return (
    <RoleGate role="customer">
      {(user) => <DashboardWelcome user={user} role="customer" />}
    </RoleGate>
  )
}
