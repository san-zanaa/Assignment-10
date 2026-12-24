import type { Metadata } from "next"
import { Suspense } from "react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  CustomerOverviewData,
  CustomerProfileCard,
  DashboardDataLoading,
  DashboardWelcomePanel,
} from "@/components/dashboard/customer-overview"
import { readPage } from "@/lib/customer-dashboard"

export const metadata: Metadata = {
  title: "Customer dashboard | Smart Waste",
}

export default async function CustomerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    requestsPage?: string | string[]
    paymentsPage?: string | string[]
  }>
}) {
  const query = await searchParams
  const requestsPage = readPage(query.requestsPage)
  const paymentsPage = readPage(query.paymentsPage)
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <DashboardWelcomePanel name={user.name.split(/\s+/)[0] || "there"} />
          <Suspense
            key={`${requestsPage}-${paymentsPage}`}
            fallback={<DashboardDataLoading />}
          >
            <CustomerOverviewData
              requestsPage={requestsPage}
              paymentsPage={paymentsPage}
            />
          </Suspense>
          <CustomerProfileCard name={user.name} email={user.email} />
        </DashboardShell>
      )}
    </RoleGate>
  )
}
