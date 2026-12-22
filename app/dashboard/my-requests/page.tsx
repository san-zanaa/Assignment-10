import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { Plus, ClipboardList } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import {
  MyRequestsContent,
  RequestsLoading,
} from "@/components/dashboard/request-management"
import { readRequestFilters, requestQuery } from "@/lib/customer-requests"

export const metadata: Metadata = { title: "My requests | EcoCycle" }

export default async function MyRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readRequestFilters(await searchParams)
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14">
                <ClipboardList aria-hidden="true" className="size-6" />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl">My Requests</h1>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                  Track your waste pickups, review collection details and manage
                  eligible cancellations.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/request-pickup"
              className={buttonVariants({ size: "lg" })}
            >
              <Plus aria-hidden="true" /> New pickup request
            </Link>
          </section>
          <Suspense key={requestQuery(filters)} fallback={<RequestsLoading />}>
            <MyRequestsContent filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
