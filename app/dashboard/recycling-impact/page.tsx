import type { Metadata } from "next"
import { Suspense } from "react"
import { Leaf } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  RecyclingImpactContent,
  RecyclingImpactLoading,
} from "@/components/dashboard/recycling-impact"

export const metadata: Metadata = { title: "Recycling impact | EcoCycle" }

export default function RecyclingImpactPage() {
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <section className="flex items-start gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14">
              <Leaf aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Recycling impact
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                See verified collection and recycling weights from your
                completed pickups.
              </p>
            </div>
          </section>
          <Suspense fallback={<RecyclingImpactLoading />}>
            <RecyclingImpactContent />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
