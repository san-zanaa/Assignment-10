import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { OperatorRequestDetail } from "@/components/operator/operator-request-detail"

export const metadata: Metadata = { title: "Pickup request details | EcoCycle" }

export default async function OperatorRequestDetailPage({
  params,
}: {
  params: Promise<{ requestNumber: string }>
}) {
  const { requestNumber } = await params
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)) notFound()
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell name={user.name} role="operator">
          <OperatorRequestDetail requestNumber={requestNumber} />
        </DashboardShell>
      )}
    </RoleGate>
  )
}
