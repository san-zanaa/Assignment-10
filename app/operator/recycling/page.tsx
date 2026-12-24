import { DemoBadge } from "@/components/ui/demo-badge"
import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Recycle } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getOperatorRequests,
  readOperatorRequestFilters,
} from "@/lib/operator-requests"

export const metadata: Metadata = { title: "Recycling | EcoCycle" }
const weight = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })
function weightText(value?: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${weight.format(value)} kg`
    : "Not recorded"
}
type RecyclingStatus = "PAID" | "COMPLETED"
function pageHref(status: RecyclingStatus, page = 1) {
  return `/operator/recycling?status=${status}&page=${page}`
}

async function RecyclingRequests({
  status,
  page,
}: {
  status: RecyclingStatus
  page: number
}) {
  let data
  try {
    data = await getOperatorRequests({
      search: "",
      status,
      category: "",
      pickupDate: "",
      sort: "created_newest",
      page,
    })
  } catch {
    return (
      <Card>
        <ErrorState
          title="Recycling requests unavailable"
          description="We couldn’t load your assigned recycling work."
          action={
            <Link
              href={pageHref(status, page)}
              className={buttonVariants({ variant: "outline" })}
            >
              Try again
            </Link>
          }
        />
      </Card>
    )
  }
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">
          {status === "PAID"
            ? "Paid requests awaiting processing"
            : "Completed recycling history"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.total} assigned {data.total === 1 ? "request" : "requests"}
        </p>
      </div>
      {data.requests.length ? (
        <ul className="divide-y">
          {data.requests.map((request) => (
            <li key={request.id} className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/operator/requests/${encodeURIComponent(request.requestNumber)}#recycling-breakdown`}
                    className="font-extrabold text-primary underline-offset-4 hover:underline"
                  >
                    {request.requestNumber}<DemoBadge record={request} />
                  </Link>
                  <p className="mt-1 text-sm font-semibold">
                    {request.customer.name}
                  </p>
                </div>
                <RequestStatusBadge status={request.status} />
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {request.categories.map((category, index) => (
                  <li
                    key={`${category.categoryName}-${index}`}
                    className="rounded-lg border bg-background p-3 text-sm"
                  >
                    <p className="font-bold">{category.categoryName}</p>
                    <p className="mt-1 text-muted-foreground">
                      Actual {weightText(category.actualWeight)} ·{" "}
                      {category.processingStatus === "PROCESSED"
                        ? "Processed"
                        : "Pending"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Recyclable {weightText(category.recyclableWeight)} ·
                      Non-recyclable {weightText(category.nonRecyclableWeight)}
                    </p>
                  </li>
                ))}
              </ul>
              <Link
                href={`/operator/requests/${encodeURIComponent(request.requestNumber)}#recycling-breakdown`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {status === "PAID" ? "Record breakdown" : "View breakdown"}
                <ArrowRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={
            status === "PAID"
              ? "No paid pickups awaiting recycling"
              : "No completed recycling records"
          }
          description={
            status === "PAID"
              ? "Assigned requests appear after payment has been verified."
              : "Completed requests will appear as categories are processed."
          }
        />
      )}
      {data.totalPages > 1 && (
        <nav
          aria-label="Recycling pages"
          className="flex flex-wrap items-center justify-between gap-2 border-t p-4"
        >
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            {data.page > 1 && (
              <Link
                href={pageHref(status, data.page - 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Previous
              </Link>
            )}
            {data.page < data.totalPages && (
              <Link
                href={pageHref(status, data.page + 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </Card>
  )
}

export default async function OperatorRecyclingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readOperatorRequestFilters(await searchParams)
  const status = filters.status === "COMPLETED" ? "COMPLETED" : "PAID"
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
              <Recycle aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl">Recycling</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Record balanced waste breakdowns for your paid pickups and view
                completed recycling work.
              </p>
            </div>
          </section>
          <nav
            aria-label="Recycling status"
            className="mt-4 flex flex-wrap gap-2"
          >
            {(["PAID", "COMPLETED"] as const).map((option) => (
              <Link
                key={option}
                href={pageHref(option)}
                aria-current={status === option ? "page" : undefined}
                className={buttonVariants({
                  variant: status === option ? "default" : "outline",
                })}
              >
                {option === "PAID" ? "Awaiting processing" : "Completed"}
              </Link>
            ))}
          </nav>
          <Suspense
            key={`${status}-${filters.page}`}
            fallback={
              <div
                role="status"
                aria-label="Loading recycling requests"
                className="space-y-3"
              >
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
            }
          >
            <RecyclingRequests status={status} page={filters.page} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
