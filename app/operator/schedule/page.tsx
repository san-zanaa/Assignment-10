import type { Metadata } from "next"
import { Suspense } from "react"
import { ArrowLeft, CalendarDays } from "lucide-react"
import Link from "next/link"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  OperatorScheduleLoading,
  OperatorScheduleView,
} from "@/components/operator/operator-schedule-view"
import { buttonVariants } from "@/components/ui/button"
import { readOperatorScheduleFilters } from "@/lib/operator-schedule"

export const metadata: Metadata = { title: "Pickup schedule | EcoCycle" }

function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

export default async function OperatorSchedulePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readOperatorScheduleFilters(
    await searchParams,
    todayInDhaka()
  )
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
              <CalendarDays aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl">Pickup schedule</h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Review the Admin-confirmed pickup times for requests assigned to
                your account.
              </p>
            </div>
          </section>
          <Suspense fallback={<OperatorScheduleLoading />}>
            <OperatorScheduleView filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
