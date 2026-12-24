import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  PackageCheck,
  Search,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getOperatorRequests,
  type OperatorAssignedRequest,
  type OperatorRequestFilters,
  type OperatorRequestList as OperatorRequestListData,
} from "@/lib/operator-requests"

const dateFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const weightFormat = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
})

const statuses = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const

function statusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase())
}

function RequestStatus({
  status,
}: {
  status: OperatorAssignedRequest["status"]
}) {
  const variant =
    status === "COMPLETED" || status === "PAID" || status === "COLLECTED"
      ? "success"
      : status === "REJECTED" || status === "CANCELLED"
        ? "danger"
        : status === "REQUESTED" ||
            status === "APPROVED" ||
            status === "SCHEDULED"
          ? "warning"
          : "neutral"
  return <Badge variant={variant}>{statusLabel(status)}</Badge>
}

function readableDate(value?: string | null) {
  if (!value) return "Not scheduled"
  const parsed = new Date(`${value.slice(0, 10)}T12:00:00+06:00`)
  return Number.isNaN(parsed.getTime())
    ? "Not scheduled"
    : dateFormat.format(parsed)
}

function totalEstimatedWeight(request: OperatorAssignedRequest) {
  return request.categories.reduce(
    (sum, category) => sum + (category.estimatedWeight ?? 0),
    0
  )
}

function recordedWeightText(request: OperatorAssignedRequest) {
  const recorded = request.categories.filter(
    (category) => typeof category.actualWeight === "number"
  )
  if (!recorded.length) return null
  const total = recorded.reduce(
    (sum, category) => sum + (category.actualWeight ?? 0),
    0
  )
  return `${recorded.length === request.categories.length ? "Actual" : "Recorded so far"} ${weightFormat.format(total)} kg`
}

function categoryText(request: OperatorAssignedRequest) {
  return (
    request.categories.map((category) => category.categoryName).join(", ") ||
    "Not recorded"
  )
}

function PickupSummary({ request }: { request: OperatorAssignedRequest }) {
  const pickupDate =
    request.pickup.scheduledDate ?? request.pickup.preferredDate
  const pickupTime =
    request.pickup.scheduledTime ?? request.pickup.preferredTime
  return (
    <div className="min-w-0">
      <p className="line-clamp-2 font-medium">
        {request.pickup.address || "Address not recorded"}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {request.pickup.serviceAreaName || "Service area not recorded"} ·{" "}
        {readableDate(pickupDate)} {pickupTime || ""}
      </p>
    </div>
  )
}

function RequestCard({ request }: { request: OperatorAssignedRequest }) {
  return (
    <article className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            className="font-extrabold text-primary underline-offset-4 hover:underline"
            href={`/operator/requests/${encodeURIComponent(request.requestNumber)}`}
          >
            {request.requestNumber}<DemoBadge record={request} />
          </Link>
          <p className="mt-1 text-sm font-semibold">{request.customer.name}</p>
          <p className="text-xs text-muted-foreground">
            {request.customer.phone || "Phone not recorded"}
          </p>
        </div>
        <RequestStatus status={request.status} />
      </div>
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Waste categories
          </p>
          <p className="mt-1 font-semibold">{categoryText(request)}</p>
          <p className="text-xs text-muted-foreground">
            Estimated {weightFormat.format(totalEstimatedWeight(request))} kg
          </p>
          {recordedWeightText(request) && (
            <p className="text-xs text-muted-foreground">
              {recordedWeightText(request)}
            </p>
          )}
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5" />
            Pickup
          </p>
          <div className="mt-1">
            <PickupSummary request={request} />
          </div>
        </div>
      </div>
      <div className="flex justify-end border-t pt-3">
        <Link
          href={`/operator/requests/${encodeURIComponent(request.requestNumber)}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Request details <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

function RequestTable({ requests }: { requests: OperatorAssignedRequest[] }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table
        aria-label="Assigned pickup requests"
        className="w-full min-w-[1050px] border-collapse text-left text-sm"
      >
        <thead className="bg-muted">
          <tr>
            {[
              "Request",
              "Customer",
              "Waste category / weight",
              "Pickup",
              "Status",
              "Action",
            ].map((label) => (
              <th key={label} scope="col" className="px-3 py-3 font-bold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id} className="border-b last:border-0">
              <td className="px-3 py-3 align-top">
                <Link
                  className="font-extrabold text-primary underline-offset-4 hover:underline"
                  href={`/operator/requests/${encodeURIComponent(request.requestNumber)}`}
                >
                  {request.requestNumber}<DemoBadge record={request} />
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  Created {readableDate(request.createdAt)}
                </p>
              </td>
              <td className="max-w-48 px-3 py-3 align-top">
                <p className="truncate font-bold">{request.customer.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {request.customer.phone || "Phone not recorded"}
                </p>
              </td>
              <td className="max-w-52 px-3 py-3 align-top">
                <p className="font-semibold">{categoryText(request)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Estimated {weightFormat.format(totalEstimatedWeight(request))}{" "}
                  kg
                </p>
                {recordedWeightText(request) && (
                  <p className="text-xs text-muted-foreground">
                    {recordedWeightText(request)}
                  </p>
                )}
              </td>
              <td className="max-w-64 px-3 py-3 align-top">
                <PickupSummary request={request} />
              </td>
              <td className="px-3 py-3 align-top">
                <RequestStatus status={request.status} />
              </td>
              <td className="px-3 py-3 align-top">
                <Link
                  href={`/operator/requests/${encodeURIComponent(request.requestNumber)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Details
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function pageHref(filters: OperatorRequestFilters, page: number) {
  const query = new URLSearchParams()
  if (filters.search) query.set("search", filters.search)
  if (filters.status !== "ALL") query.set("status", filters.status)
  if (filters.category) query.set("category", filters.category)
  if (filters.pickupDate) query.set("pickupDate", filters.pickupDate)
  if (filters.sort !== "pickup_asc") query.set("sort", filters.sort)
  query.set("page", String(page))
  return `/operator/requests?${query.toString()}`
}

function Statistics({ stats }: { stats: OperatorRequestListData["stats"] }) {
  const items = [
    {
      label: "Total assigned",
      value: stats.totalAssignedRequests,
      icon: ClipboardList,
    },
    {
      label: "Assigned in last 7 days",
      value: stats.newAssignedRequests,
      icon: Clock3,
    },
    {
      label: "Scheduled pickups",
      value: stats.scheduledPickups,
      icon: CalendarDays,
    },
    {
      label: "Collected requests",
      value: stats.collectedRequests,
      icon: PackageCheck,
    },
    {
      label: "Completed requests",
      value: stats.completedRequests,
      icon: CheckCircle2,
    },
    {
      label: "Cancelled requests",
      value: stats.cancelledRequests,
      icon: XCircle,
    },
  ]
  return (
    <section
      aria-label="Assigned request statistics"
      className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3"
    >
      {items.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="flex min-w-0 items-center gap-3 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 text-xl font-extrabold">
              {value.toLocaleString("en-BD")}
            </p>
          </div>
        </Card>
      ))}
    </section>
  )
}

export function OperatorRequestListLoading() {
  return (
    <div
      role="status"
      aria-label="Loading assigned requests"
      className="space-y-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  )
}

export async function OperatorRequestList({
  filters,
}: {
  filters: OperatorRequestFilters
}) {
  let data
  try {
    data = await getOperatorRequests(filters)
  } catch {
    return (
      <Card>
        <ErrorState
          title="Assigned requests unavailable"
          description="We couldn’t load your assigned requests. Check your connection and try again."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/operator/requests"
            >
              Try again
            </Link>
          }
        />
      </Card>
    )
  }
  const hasActiveFilter = Boolean(
    filters.search ||
    filters.status !== "ALL" ||
    filters.category ||
    filters.pickupDate
  )
  return (
    <div className="space-y-5">
      <Statistics stats={data.stats} />
      <Card className="overflow-hidden">
        <div className="border-b p-4 sm:p-5">
          <h2 className="text-lg font-extrabold">Assigned pickup requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Search and review requests assigned to your operator account.
          </p>
        </div>
        <form
          action="/operator/requests"
          className="grid gap-3 border-b p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <label className="relative sm:col-span-2">
            <span className="sr-only">Search request ID or customer name</span>
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              name="search"
              className="pl-9"
              defaultValue={filters.search}
              placeholder="Request ID or customer"
            />
          </label>
          <label>
            <span className="sr-only">Filter by request status</span>
            <Select name="status" defaultValue={filters.status}>
              <option value="ALL">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </Select>
          </label>
          <label>
            <span className="sr-only">Filter by waste category</span>
            <Select name="category" defaultValue={filters.category}>
              <option value="">All categories</option>
              {data.categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </label>
          <label>
            <span className="sr-only">Filter by pickup date</span>
            <Input
              type="date"
              name="pickupDate"
              defaultValue={filters.pickupDate}
            />
          </label>
          <label>
            <span className="sr-only">Sort assigned requests</span>
            <Select name="sort" defaultValue={filters.sort}>
              <option value="pickup_asc">Pickup date: earliest</option>
              <option value="pickup_desc">Pickup date: latest</option>
              <option value="created_newest">Created: newest</option>
              <option value="created_oldest">Created: oldest</option>
            </Select>
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
            <button type="submit" className={buttonVariants({ size: "sm" })}>
              Apply filters
            </button>
            {hasActiveFilter && (
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href="/operator/requests"
              >
                Clear filters
              </Link>
            )}
          </div>
        </form>
        {data.requests.length ? (
          <>
            <RequestTable requests={data.requests} />
            <div className="grid gap-3 p-4 md:hidden">
              {data.requests.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </div>
            <nav
              aria-label="Assigned request result pages"
              className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm"
            >
              <p className="text-muted-foreground">
                {data.total.toLocaleString("en-BD")} matching requests · page{" "}
                {data.page} of {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Link
                  aria-disabled={data.page <= 1}
                  tabIndex={data.page <= 1 ? -1 : undefined}
                  href={pageHref(filters, Math.max(1, data.page - 1))}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ArrowLeft aria-hidden="true" />
                  Previous
                </Link>
                <Link
                  aria-disabled={data.page >= data.totalPages}
                  tabIndex={data.page >= data.totalPages ? -1 : undefined}
                  href={pageHref(
                    filters,
                    Math.min(data.totalPages, data.page + 1)
                  )}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Next
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </nav>
          </>
        ) : (
          <div className="p-4 sm:p-5">
            <EmptyState
              title={
                hasActiveFilter
                  ? "No matching assigned requests"
                  : "No assigned requests yet"
              }
              description={
                hasActiveFilter
                  ? "Try changing or clearing your filters."
                  : "Requests assigned to your operator account will appear here."
              }
            />
          </div>
        )}
      </Card>
    </div>
  )
}
