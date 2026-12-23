import type { Metadata } from "next"
import { Suspense } from "react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  OperatorOverviewData,
  OperatorOverviewLoading,
} from "@/components/operator/operator-overview"

export const metadata: Metadata = {
  title: "Operator dashboard | Smart Waste",
}

export default function OperatorDashboardPage() {
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell name={user.name} role="operator">
          <Suspense fallback={<OperatorOverviewLoading />}>
            <OperatorOverviewData />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
