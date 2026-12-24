import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  PackageCheck,
  Plus,
  Search,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { CancelRequestButton } from "./cancel-request-button"
import { StripeCheckoutButton } from "./stripe-checkout-button"
import {
  requestStatuses,
  requestQuery,
  getMyRequest,
  getMyRequests,
  type ManagedRequest,
  type RequestDetail,
  type RequestFilters,
  type RequestList,
} from "@/lib/customer-requests"
import type { RequestStatus } from "@/lib/customer-dashboard"
import { pickupMoney } from "@/lib/pickup-types"
import { cn } from "@/lib/utils"

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const dateTimeFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
})
const weightFormatter = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
})
const lifecycle: readonly RequestStatus[] = requestStatuses.filter(
  (status) => status !== "REJECTED" && status !== "CANCELLED"
)

function label(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^\w/, (character) => character.toUpperCase())
}

function displayDate(value?: string, withTime = false) {
  if (!value) return "Not recorded"
  const date = new Date(value)
  return Number.isFinite(date.getTime())
    ? (withTime ? dateTimeFormatter : dateFormatter).format(date)
    : "Not recorded"
}

function displayWeight(value?: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${weightFormatter.format(value)} kg`
    : "Not recorded"
}

function totalWeight(
  request: ManagedRequest,
  field: "estimatedWeight" | "actualWeight"
) {
  const values = request.categories.flatMap((category) =>
    typeof category[field] === "number" ? [category[field]] : []
  )
  return values.length
    ? values.reduce((total, value) => total + value, 0)
    : undefined
}

function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const variant =
    status === "REJECTED" || status === "CANCELLED"
      ? "danger"
      : status === "COMPLETED" || status === "PAID" || status === "COLLECTED"
        ? "success"
        : status === "REQUESTED" || status === "AWAITING_PAYMENT"
          ? "warning"
          : "accent"
  return <Badge variant={variant}>{label(status)}</Badge>
}

function PaymentStatusBadge({
  status,
}: {
  status?: ManagedRequest["paymentStatus"]
}) {
  if (!status)
    return <span className="text-sm text-muted-foreground">Not recorded</span>
  return (
    <Badge
      variant={
        status === "PAID"
          ? "success"
          : status === "FAILED"
            ? "danger"
            : status === "PENDING"
              ? "warning"
              : "neutral"
      }
    >
      {label(status)}
    </Badge>
  )
}

function requestAmount(request: ManagedRequest) {
  const hasFinal =
    lifecycle.indexOf(request.status) >= lifecycle.indexOf("COLLECTED") &&
    typeof request.finalFee === "number"
  const value = hasFinal ? request.finalFee : request.estimatedFee
  return {
    label: hasFinal ? "Final amount" : "Estimated amount",
    value:
      typeof value === "number" ? pickupMoney.format(value) : "Not recorded",
  }
}

export function RequestsLoading() {
  return (
    <div role="status" aria-label="Loading your requests" className="space-y-4">
      <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Card key={index} className="space-y-3 p-5">
            <Skeleton className="size-10" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-8 w-1/3" />
          </Card>
        ))}
      </div>
      <Card className="space-y-3 p-5">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-28 w-full" />
      </Card>
    </div>
  )
}

function Stats({ counts }: { counts: RequestList["counts"] }) {
  const stats = [
    {
      title: "Total requests",
      value: counts.total,
      icon: ClipboardList,
      color: "bg-secondary text-primary",
    },
    {
      title: "Pending requests",
      value: counts.pending,
      icon: Clock3,
      color: "bg-warning-surface text-warning",
    },
    {
      title: "Completed requests",
      value: counts.completed,
      icon: CheckCircle2,
      color: "bg-success-surface text-success",
    },
    {
      title: "Cancelled or rejected",
      value: counts.cancelledOrRejected,
      icon: XCircle,
      color: "bg-danger-surface text-destructive",
    },
  ]
  return (
    <section
      aria-label="Request statistics"
      className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map(({ title, value, icon: Icon, color }) => (
        <Card key={title} className="min-w-0 p-4 sm:p-5">
          <span
            className={cn("grid size-11 place-items-center rounded-xl", color)}
          >
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <p className="mt-4 text-sm font-semibold text-muted-foreground">
            {title}
          </p>
          <p className="mt-2 text-3xl font-extrabold">{value}</p>
        </Card>
      ))}
    </section>
  )
}

function Filters({ filters }: { filters: RequestFilters }) {
  return (
    <Card className="p-4 sm:p-5">
      <form
        action="/dashboard/my-requests"
        method="get"
        key={requestQuery(filters)}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        aria-label="Filter pickup requests"
      >
        <label
          className="grid min-w-0 gap-1.5 text-sm font-bold xl:col-span-2"
          htmlFor="request-search"
        >
          Request ID
          <div className="relative">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="request-search"
              name="search"
              type="search"
              placeholder="Search request number"
              defaultValue={filters.search}
              maxLength={80}
              className="pl-9 font-normal"
            />
          </div>
        </label>
        <label
          className="grid min-w-0 gap-1.5 text-sm font-bold"
          htmlFor="request-status"
        >
          Request status
          <Select
            id="request-status"
            name="status"
            defaultValue={filters.status}
            className="font-normal"
          >
            <option value="ALL">All statuses</option>
            {requestStatuses.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </Select>
        </label>
        <label
          className="grid min-w-0 gap-1.5 text-sm font-bold"
          htmlFor="request-from"
        >
          Created from
          <Input
            id="request-from"
            name="from"
            type="date"
            defaultValue={filters.from}
            className="font-normal"
          />
        </label>
        <label
          className="grid min-w-0 gap-1.5 text-sm font-bold"
          htmlFor="request-to"
        >
          Created to
          <Input
            id="request-to"
            name="to"
            type="date"
            defaultValue={filters.to}
            className="font-normal"
          />
        </label>
        <label
          className="grid min-w-0 gap-1.5 text-sm font-bold"
          htmlFor="request-sort"
        >
          Sort by
          <Select
            id="request-sort"
            name="sort"
            defaultValue={filters.sort}
            className="font-normal"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </label>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-4">
          <button type="submit" className={buttonVariants()}>
            Apply filters
          </button>
          <Link
            href="/dashboard/my-requests"
            className={buttonVariants({ variant: "outline" })}
          >
            Clear filters
          </Link>
        </div>
      </form>
    </Card>
  )
}

function RequestCard({ request }: { request: ManagedRequest }) {
  const amount = requestAmount(request)
  const actual = totalWeight(request, "actualWeight")
  const estimated = totalWeight(request, "estimatedWeight")
  return (
    <Card className="flex min-w-0 flex-col p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
            <PackageCheck aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold break-all">
              {request.requestNumber}<DemoBadge record={request} />
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Created {displayDate(request.createdAt)}
            </p>
          </div>
        </div>
        <RequestStatusBadge status={request.status} />
      </div>
      <div className="mt-4 rounded-lg bg-background p-3">
        <p className="text-xs font-semibold text-muted-foreground">
          Waste categories
        </p>
        <p className="mt-1 text-sm font-bold break-words">
          {request.categories
            .map((category) => category.categoryName)
            .join(", ") || "Not recorded"}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Estimated weight</dt>
            <dd className="mt-1 font-extrabold">{displayWeight(estimated)}</dd>
          </div>
          {actual !== undefined && (
            <div>
              <dt className="text-muted-foreground">Actual weight</dt>
              <dd className="mt-1 font-extrabold">{displayWeight(actual)}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="mt-4 grid gap-3 text-sm">
        <div className="flex items-start gap-2.5">
          <MapPin
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">
              Pickup address
            </p>
            <p className="mt-1 break-words">
              {request.pickup.address || "Not recorded"}
              {request.pickup.serviceAreaName && (
                <span className="block text-xs text-muted-foreground">
                  {request.pickup.serviceAreaName}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <CalendarClock
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              Preferred pickup
            </p>
            <p className="mt-1">
              {displayDate(request.pickup.preferredDate)}
              {request.pickup.preferredTime
                ? ` at ${request.pickup.preferredTime}`
                : ""}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-t pt-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              {amount.label}
            </p>
            <p className="mt-1 text-lg font-extrabold break-all">
              {amount.value}
            </p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">
              Payment status
            </p>
            <PaymentStatusBadge status={request.paymentStatus} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/dashboard/my-requests/${encodeURIComponent(request.requestNumber)}`}
            className={buttonVariants({ variant: "outline" })}
          >
            View details <ArrowRight aria-hidden="true" />
          </Link>
          <CancelRequestButton
            requestNumber={request.requestNumber}
            canCancel={request.canCancel}
          />
        </div>
      </div>
    </Card>
  )
}

function RequestsPagination({
  data,
  filters,
}: {
  data: RequestList
  filters: RequestFilters
}) {
  const pages = Math.max(1, Math.ceil(data.filteredTotal / data.pageSize))
  if (pages === 1 && data.page === 1) return null
  const href = (page: number) =>
    `/dashboard/my-requests?${requestQuery({ ...filters, page })}`
  return (
    <nav
      aria-label="Request pagination"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      <span className="text-muted-foreground">
        Page {data.page} of {pages}
      </span>
      <div className="flex gap-2">
        {data.page > 1 && (
          <Link
            href={href(Math.min(data.page - 1, pages))}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Previous
          </Link>
        )}
        {data.page < pages && (
          <Link
            href={href(data.page + 1)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Next
          </Link>
        )}
      </div>
    </nav>
  )
}

export async function MyRequestsContent({
  filters,
}: {
  filters: RequestFilters
}) {
  if (filters.from && filters.to && filters.from > filters.to)
    return (
      <>
        <Filters filters={filters} />
        <Card>
          <ErrorState
            title="Check the date range"
            description="The start date must be on or before the end date."
          />
        </Card>
      </>
    )
  const data = await getMyRequests(filters).catch(() => null)
  if (!data)
    return (
      <>
        <Filters filters={filters} />
        <Card>
          <ErrorState
            title="Your requests are temporarily unavailable"
            description="We couldn't load your request history. Please try again."
            action={
              <a
                href={`/dashboard/my-requests?${requestQuery(filters)}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Retry requests
              </a>
            }
          />
        </Card>
      </>
    )
  return (
    <>
      <Stats counts={data.counts} />
      <Filters filters={filters} />
      <section aria-labelledby="request-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="request-list-heading" className="text-xl">
              Pickup history
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.filteredTotal}{" "}
              {data.filteredTotal === 1 ? "request" : "requests"} found
            </p>
          </div>
        </div>
        {data.requests.length ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {data.requests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              title={
                data.counts.total
                  ? "No matching requests"
                  : "No pickup requests yet"
              }
              description={
                data.counts.total
                  ? "Try a different request ID, status or date range."
                  : "Your submitted waste pickup requests will appear here."
              }
              action={
                data.counts.total ? (
                  <Link
                    href="/dashboard/my-requests"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Clear filters
                  </Link>
                ) : (
                  <UniversalPickupRequestTrigger>
                    <Plus aria-hidden="true" /> Request a pickup
                  </UniversalPickupRequestTrigger>
                )
              }
            />
          </Card>
        )}
        <RequestsPagination data={data} filters={filters} />
      </section>
    </>
  )
}

function DetailSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <Card className="min-w-0 p-4 sm:p-6">
      <h2 className="text-xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </Card>
  )
}

function Timeline({ request }: { request: RequestDetail }) {
  const terminal =
    request.status === "REJECTED" || request.status === "CANCELLED"
  const currentIndex = lifecycle.indexOf(request.status)
  const stages = terminal
    ? request.timeline.map((event) => ({
        status: event.status,
        at: event.at,
        done: event.status !== request.status,
      }))
    : lifecycle.map((status, index) => ({
        status,
        at: request.timeline.find((event) => event.status === status)?.at,
        done: index < currentIndex,
      }))
  return (
    <DetailSection title="Request timeline">
      <ol className="space-y-4">
        {stages.map(({ status, at, done }, index) => {
          const current = status === request.status
          return (
            <li
              key={`${status}-${index}`}
              className="relative flex items-start gap-3"
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full",
                  current
                    ? "bg-primary text-primary-foreground"
                    : done
                      ? "bg-secondary text-primary"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {done ? (
                  <CheckCircle2 aria-hidden="true" className="size-5" />
                ) : current ? (
                  <Clock3 aria-hidden="true" className="size-4" />
                ) : (
                  <span
                    className="size-2 rounded-full bg-current"
                    aria-hidden="true"
                  />
                )}
              </span>
              <div className="min-w-0 flex-1 pt-1">
                <p
                  className={cn(
                    "text-sm font-bold",
                    !done && !current && "text-muted-foreground"
                  )}
                >
                  {label(status)}{" "}
                  {current && (
                    <Badge variant="success" className="ml-2">
                      Current
                    </Badge>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {at
                    ? displayDate(at, true)
                    : current
                      ? "Current request status"
                      : done
                        ? "Stage reached"
                        : "Upcoming"}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </DetailSection>
  )
}

function RequestDetails({ request }: { request: RequestDetail }) {
  const amount = requestAmount(request)
  const pickup = request.pickup
  return (
    <>
      <Card className="p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-foreground">
              Pickup request
            </p>
            <h1 className="mt-1 text-2xl font-extrabold break-all sm:text-3xl">
              {request.requestNumber}<DemoBadge record={request} />
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Submitted {displayDate(request.createdAt, true)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RequestStatusBadge status={request.status} />
            <CancelRequestButton
              requestNumber={request.requestNumber}
              canCancel={request.canCancel}
            />
          </div>
        </div>
        {request.rejectionReason && (
          <div className="mt-4 rounded-lg bg-danger-surface p-4 text-sm text-destructive">
            <p className="font-bold">Rejection reason</p>
            <p className="mt-1 break-words">{request.rejectionReason}</p>
          </div>
        )}
      </Card>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <DetailSection title="Waste information">
            <div className="grid gap-3">
              {request.categories.length ? (
                request.categories.map((category, index) => (
                  <div
                    key={index}
                    className="rounded-lg border bg-background p-4"
                  >
                    <h3 className="text-base break-words">
                      {category.categoryName}
                    </h3>
                    <dl className="mt-3 grid gap-3 text-sm min-[480px]:grid-cols-2">
                      <div>
                        <dt className="text-muted-foreground">
                          Estimated weight
                        </dt>
                        <dd className="mt-1 font-bold">
                          {displayWeight(category.estimatedWeight)}
                        </dd>
                      </div>
                      {typeof category.actualWeight === "number" && (
                        <div>
                          <dt className="text-muted-foreground">
                            Actual weight
                          </dt>
                          <dd className="mt-1 font-bold">
                            {displayWeight(category.actualWeight)}
                          </dd>
                        </div>
                      )}
                      {typeof category.unitPrice === "number" && (
                        <div>
                          <dt className="text-muted-foreground">
                            Saved unit price
                          </dt>
                          <dd className="mt-1 font-bold">
                            {pickupMoney.format(category.unitPrice)}/kg
                          </dd>
                        </div>
                      )}
                      {category.processingStatus && (
                        <div>
                          <dt className="text-muted-foreground">
                            Processing status
                          </dt>
                          <dd className="mt-1 font-bold">
                            {label(category.processingStatus)}
                          </dd>
                        </div>
                      )}
                      {typeof category.recyclableWeight === "number" && (
                        <div>
                          <dt className="text-muted-foreground">
                            Recyclable weight
                          </dt>
                          <dd className="mt-1 font-bold">
                            {displayWeight(category.recyclableWeight)}
                          </dd>
                        </div>
                      )}
                      {typeof category.nonRecyclableWeight === "number" && (
                        <div>
                          <dt className="text-muted-foreground">
                            Non-recyclable weight
                          </dt>
                          <dd className="mt-1 font-bold">
                            {displayWeight(category.nonRecyclableWeight)}
                          </dd>
                        </div>
                      )}
                    </dl>
                    {category.notes && (
                      <p className="mt-3 border-t pt-3 text-sm break-words text-muted-foreground">
                        Notes: {category.notes}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No category information recorded.
                </p>
              )}
            </div>
          </DetailSection>
          <DetailSection title="Pickup information">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Contact name", pickup.contactName],
                ["Phone number", pickup.phone],
                ["Service area", pickup.serviceAreaName],
                ["Preferred pickup date", displayDate(pickup.preferredDate)],
                ["Preferred time (Bangladesh)", pickup.preferredTime],
                ...(pickup.scheduledDate
                  ? [
                      ["Scheduled pickup date", displayDate(pickup.scheduledDate)],
                      ["Scheduled time (Bangladesh)", pickup.scheduledTime],
                    ]
                  : []),
                ["Pickup address", pickup.address],
                ["Additional instructions", pickup.instructions || "None"],
              ].map(([name, value]) => (
                <div
                  key={name}
                  className={cn(
                    name === "Pickup address" ||
                      name === "Additional instructions"
                      ? "sm:col-span-2"
                      : ""
                  )}
                >
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="mt-1 font-semibold break-words">
                    {value || "Not recorded"}
                  </dd>
                </div>
              ))}
            </dl>
            {request.operatorName && (
              <div className="mt-5 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  Assigned operator
                </p>
                <p className="mt-1 font-bold">{request.operatorName}</p>
              </div>
            )}
          </DetailSection>
          <DetailSection title="Payment information">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg bg-secondary p-4">
              <div>
                <p className="text-sm font-semibold">{amount.label}</p>
                <p className="mt-1 text-2xl font-extrabold break-all">
                  {amount.value}
                </p>
                {amount.label === "Final amount" &&
                  typeof request.estimatedFee === "number" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Original estimate:{" "}
                      {pickupMoney.format(request.estimatedFee)}
                    </p>
                  )}
              </div>
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            {!request.isDemo && request.status === "AWAITING_PAYMENT" && (request.paymentStatus === "UNPAID" || request.paymentStatus === "FAILED") && (
              <div className="mt-4"><StripeCheckoutButton requestNumber={request.requestNumber} /></div>
            )}
            {request.paymentStatus === "PENDING" && <p className="mt-3 text-sm text-muted-foreground">Stripe is verifying the payment. The status will update after the signed webhook is received.</p>}
            {request.payments.length ? (
              <div className="mt-4">
                <h3 className="text-base">Recent payment records</h3>
                <ul className="mt-3 divide-y">
                  {request.payments.map((payment, index) => (
                    <li
                      key={index}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-bold">
                          {pickupMoney.format(payment.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {displayDate(payment.createdAt)}
                          {payment.verifiedAt
                            ? ` · Verified ${displayDate(payment.verifiedAt)}`
                            : ""}
                        </p>
                      </div>
                      {payment.status === "PAID" && !payment.verifiedAt ? (
                        <Badge variant="warning">Pending verification</Badge>
                      ) : (
                        <PaymentStatusBadge status={payment.status} />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                No payment attempts are recorded for this request.
              </p>
            )}
          </DetailSection>
        </div>
        <Timeline request={request} />
      </div>
    </>
  )
}

export async function RequestDetailContent({
  requestNumber,
}: {
  requestNumber: string
}) {
  let request: RequestDetail | null
  try {
    request = await getMyRequest(requestNumber)
  } catch {
    return (
      <Card>
        <ErrorState
          title="Request details unavailable"
          description="Please try loading this request again."
          action={
            <a
              href={`/dashboard/my-requests/${encodeURIComponent(requestNumber)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Retry details
            </a>
          }
        />
      </Card>
    )
  }
  if (!request)
    return (
      <Card>
        <EmptyState
          title="Request not found"
          description="This pickup request is unavailable in your account."
          action={
            <Link
              href="/dashboard/my-requests"
              className={buttonVariants({ variant: "outline" })}
            >
              <ArrowLeft aria-hidden="true" /> My requests
            </Link>
          }
        />
      </Card>
    )
  return <RequestDetails request={request} />
}
