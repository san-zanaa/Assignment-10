import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardWelcome } from "@/components/auth/dashboard-welcome"

export const metadata: Metadata = {
  title: "Operator dashboard | Smart Waste",
}

export default function OperatorDashboardPage() {
  return (
    <RoleGate role="operator">
      {(user) => <DashboardWelcome user={user} role="operator" />}
    </RoleGate>
  )
}
