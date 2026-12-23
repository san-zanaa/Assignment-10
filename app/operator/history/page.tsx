import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ArrowLeft, Scale } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  CollectionHistoryLoading,
  OperatorHistoryManagement,
} from "@/components/operator/operator-history-management"
import { buttonVariants } from "@/components/ui/button"
import {
  collectionHistoryQuery,
  readCollectionHistoryFilters,
} from "@/lib/operator-history"

export const metadata: Metadata = { title: "Collection history | EcoCycle" }

export default async function OperatorHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readCollectionHistoryFilters(await searchParams)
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
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
              <Scale aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl">Collection history</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Review your collected pickups, measured weights, recycling
                results and request progress.
              </p>
            </div>
          </section>
          <Suspense
            key={collectionHistoryQuery(filters)}
            fallback={<CollectionHistoryLoading />}
          >
            <OperatorHistoryManagement filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
