import type { Metadata } from "next"
import { Suspense } from "react"
import { ArrowLeft, ClipboardList } from "lucide-react"
import Link from "next/link"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  OperatorRequestList,
  OperatorRequestListLoading,
} from "@/components/operator/operator-request-management"
import { buttonVariants } from "@/components/ui/button"
import {
  readOperatorRequestFilters,
  operatorRequestQuery,
} from "@/lib/operator-requests"

export const metadata: Metadata = {
  title: "Assigned pickup requests | EcoCycle",
}

export default async function OperatorRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readOperatorRequestFilters(await searchParams)
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell name={user.name} role="operator">
          <Link
            href="/operator/dashboard"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft aria-hidden="true" /> Operator dashboard
          </Link>
          <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14">
              <ClipboardList aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl">Assigned pickup requests</h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Review customer pickup details and update eligible scheduled
                collections.
              </p>
            </div>
          </section>
          <Suspense
            key={operatorRequestQuery(filters)}
            fallback={<OperatorRequestListLoading />}
          >
            <OperatorRequestList filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
