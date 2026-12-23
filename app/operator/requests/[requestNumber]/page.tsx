import type { Metadata } from "next"
import { Suspense } from "react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  OperatorRequestDetail,
  OperatorRequestDetailLoading,
} from "@/components/operator/operator-request-detail"

export const metadata: Metadata = { title: "Pickup request details | EcoCycle" }

export default async function OperatorRequestDetailPage({
  params,
}: {
  params: Promise<{ requestNumber: string }>
}) {
  const { requestNumber } = await params
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell name={user.name} role="operator">
          <Suspense
            key={requestNumber}
            fallback={<OperatorRequestDetailLoading />}
          >
            <OperatorRequestDetail requestNumber={requestNumber} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
