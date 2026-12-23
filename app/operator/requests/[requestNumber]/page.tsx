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
  searchParams,
}: {
  params: Promise<{ requestNumber: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { requestNumber } = await params
  const history = (await searchParams).view === "history"
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell name={user.name} role="operator">
          <Suspense
            key={`${requestNumber}-${history}`}
            fallback={<OperatorRequestDetailLoading history={history} />}
          >
            <OperatorRequestDetail
              requestNumber={requestNumber}
              history={history}
            />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
