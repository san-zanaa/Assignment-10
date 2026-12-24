import { DemoBadge } from "@/components/ui/demo-badge"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Leaf,
  Scale,
  UserRound,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getOperatorDashboard,
  type OperatorDashboardRequest,
  type OperatorRequestStatus,
} from "@/lib/operator-dashboard"
import { cn } from "@/lib/utils"

const day = new Intl.DateTimeFormat("en-BD", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const shortDate = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const number = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })

const statusLabels: Record<OperatorRequestStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  SCHEDULED: "Scheduled",
  COLLECTED: "Collected",
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
}

function RequestStatus({ status }: { status: OperatorRequestStatus }) {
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
  return <Badge variant={variant}>{statusLabels[status]}</Badge>
}

function categorySummary(request: OperatorDashboardRequest) {
  return (
    request.categories.map((category) => category.categoryName).join(", ") ||
    "Category unavailable"
  )
}

function CategoryLines({ request }: { request: OperatorDashboardRequest }) {
  return (
    <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
      {request.categories.map((category, index) => (
        <li
          key={`${category.categoryName}-${index}`}
          className="rounded-lg bg-muted/60 px-3 py-2"
        >
          <span className="font-semibold">{category.categoryName}</span>
          {typeof category.estimatedWeight === "number" && (
            <span className="ml-2 text-muted-foreground">
              {number.format(category.estimatedWeight)} kg estimated
            </span>
          )}
          {typeof category.actualWeight === "number" && (
            <span className="ml-2 text-muted-foreground">
              {number.format(category.actualWeight)} kg collected
            </span>
          )}
          {typeof category.recyclableWeight === "number" &&
            typeof category.nonRecyclableWeight === "number" && (
              <p className="mt-1 text-xs text-muted-foreground">
                Recyclable {number.format(category.recyclableWeight)} kg ·
                Non-recyclable {number.format(category.nonRecyclableWeight)} kg
              </p>
            )}
        </li>
      ))}
    </ul>
  )
}

function Welcome({
  data,
}: {
  data: Awaited<ReturnType<typeof getOperatorDashboard>>
}) {
  const firstName = data.operator.name.trim().split(/\s+/)[0] || "there"
  const dateValue = new Date(`${data.date}T12:00:00+06:00`)
  const initials =
    data.operator.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "O"
  return (
    <section
      id="overview"
      className="relative overflow-hidden rounded-2xl bg-forest p-5 text-warm-white sm:p-8 lg:p-9"
    >
      <span id="operator-profile" className="sr-only">
        Operator profile overview
      </span>
      <div
        className="absolute -right-12 -bottom-20 size-56 rounded-full border-[28px] border-leaf/40"
        aria-hidden="true"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-sm font-bold text-lime">
            <Leaf aria-hidden="true" className="size-4" /> Operator workspace
          </p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Good day, {firstName}
          </h1>
          <p className="mt-2 text-sm text-mint sm:text-base">
            Here&apos;s your assigned collection work and pickup schedule.
          </p>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-mint">
            <CalendarDays aria-hidden="true" className="size-4" />
            {day.format(dateValue)}
          </p>
        </div>
        <div
          className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3"
          aria-label={`Operator account status: ${data.operator.status.toLowerCase()}`}
        >
          {data.operator.image ? (
            <Image
              src={data.operator.image}
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-12 place-items-center rounded-full bg-lime font-extrabold text-ink"
            >
              {initials}
            </span>
          )}
          <span>
            <span className="block text-sm font-bold">
              {data.operator.name || "Operator"}
            </span>
            <span className="mt-1 block text-xs text-mint">
              Account {data.operator.status.toLowerCase()}
            </span>
          </span>
        </div>
      </div>
    </section>
  )
}

function Statistics({
  data,
}: {
  data: Awaited<ReturnType<typeof getOperatorDashboard>>
}) {
  const stats = [
    {
      label: "Total assigned",
      value: number.format(data.stats.totalAssignedRequests),
      icon: ClipboardList,
      tone: "bg-secondary text-primary",
    },
    {
      label: "New assigned",
      value: number.format(data.stats.newAssignedRequests),
      icon: Leaf,
      tone: "bg-accent/50 text-ink",
    },
    {
      label: "Scheduled pickups",
      value: number.format(data.stats.scheduledPickups),
      icon: CalendarDays,
      tone: "bg-warning-surface text-warning",
    },
    {
      label: "Completed pickups",
      value: number.format(data.stats.completedPickups),
      icon: CheckCircle2,
      tone: "bg-success-surface text-success",
    },
    {
      label: "Pending pickups",
      value: number.format(data.stats.pendingPickups),
      icon: Clock3,
      tone: "bg-muted text-muted-foreground",
    },
    {
      label: "Actual waste collected",
      value: `${number.format(data.stats.totalActualWeightKg)} kg`,
      icon: Scale,
      tone: "bg-secondary text-primary",
    },
  ]
  return (
    <section
      aria-label="Your assigned collection statistics"
      className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3"
    >
      {stats.map(({ label, value, icon: Icon, tone }) => (
        <Card key={label} className="min-w-0 p-4 sm:p-5">
          <span
            className={cn("grid size-10 place-items-center rounded-lg", tone)}
          >
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <p className="mt-4 text-sm font-semibold text-muted-foreground">
            {label}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight break-words">
            {value}
          </p>
        </Card>
      ))}
    </section>
  )
}

function TodaySchedule({ requests }: { requests: OperatorDashboardRequest[] }) {
  return (
    <Card id="today-schedule" className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">
            Today&apos;s pickup schedule
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Scheduled collections assigned to you for today.
          </p>
        </div>
        <span className="text-sm font-semibold text-muted-foreground">
          {requests.length} {requests.length === 1 ? "pickup" : "pickups"}
        </span>
      </div>
      {requests.length ? (
        <ul className="divide-y">
          {requests.map((request) => (
            <li key={request.requestNumber} className="p-4 sm:p-5">
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span className="min-w-0">
                    <span className="block font-extrabold text-primary">
                      {request.requestNumber}<DemoBadge record={request} />
                    </span>
                    <span className="mt-1 block text-sm font-semibold">
                      {request.customerName}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {categorySummary(request)}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-secondary px-3 py-2 text-sm font-bold text-primary">
                      {request.scheduledTime || "Time not set"}
                    </span>
                    <RequestStatus status={request.status} />
                    <span className="sr-only">Toggle request details</span>
                  </span>
                </summary>
                <div className="mt-4 border-t pt-4">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Pickup address
                      </dt>
                      <dd className="mt-1 font-medium">
                        {request.pickupAddress || "Address unavailable"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Scheduled date and time
                      </dt>
                      <dd className="mt-1 font-medium">
                        {request.pickupDate
                          ? shortDate.format(
                              new Date(`${request.pickupDate}T12:00:00+06:00`)
                            )
                          : "Today"}{" "}
                        · {request.scheduledTime || "Time not set"}
                      </dd>
                    </div>
                  </dl>
                  <CategoryLines request={request} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <div className="p-3 sm:p-5">
          <EmptyState
            title="No pickups scheduled today"
            description="Your schedule is clear for today. Newly assigned pickups will appear here."
          />
        </div>
      )}
    </Card>
  )
}

function RecentRequests({
  requests,
}: {
  requests: OperatorDashboardRequest[]
}) {
  return (
    <Card id="recent-requests" className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">Recent assigned requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Latest assignment activity for your account.
          </p>
        </div>
        <span className="text-sm font-semibold text-muted-foreground">
          {requests.length} shown
        </span>
      </div>
      {requests.length ? (
        <ul className="divide-y">
          {requests.map((request) => (
            <li
              key={request.requestNumber}
              className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
            >
              <div className="min-w-0">
                <p className="font-extrabold text-primary">
                  {request.requestNumber}<DemoBadge record={request} />
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {request.customerName}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {categorySummary(request)} ·{" "}
                  {request.pickupDate
                    ? shortDate.format(
                        new Date(`${request.pickupDate}T12:00:00+06:00`)
                      )
                    : "Pickup date pending"}
                </p>
              </div>
              <RequestStatus status={request.status} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="p-3 sm:p-5">
          <EmptyState
            title="No assigned requests yet"
            description="Requests assigned by Admin will appear here."
          />
        </div>
      )}
      <div className="border-t p-4">
        <p className="text-xs text-muted-foreground">
          Request details are shown inline for today&apos;s schedule. The full
          assigned request workspace is not available yet.
        </p>
      </div>
    </Card>
  )
}

function CollectionProgress({
  data,
}: {
  data: Awaited<ReturnType<typeof getOperatorDashboard>>
}) {
  const progress = [
    {
      label: "Completed this week",
      value: data.progress.completedThisWeek,
      icon: CheckCircle2,
    },
    {
      label: "Remaining scheduled pickups",
      value: data.progress.remainingScheduledPickups,
      icon: Clock3,
    },
    {
      label: "Actual weight collected this month",
      value: `${number.format(data.progress.actualWeightThisMonthKg)} kg`,
      icon: Scale,
    },
  ]
  return (
    <Card id="collection-progress" className="p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-extrabold">Collection progress</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Based on your assigned requests and recorded collection weights.
        </p>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {progress.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border bg-background p-4">
            <Icon aria-hidden="true" className="size-5 text-primary" />
            <p className="mt-3 text-xs font-semibold text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 text-xl font-extrabold">
              {typeof value === "number" ? number.format(value) : value}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">Recent recycling results</h3>
          <Link
            href="/operator/recycling?status=COMPLETED"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View recycling history
          </Link>
        </div>
        {data.recentRequests.some((request) =>
          request.categories.some(
            (category) => category.processingStatus === "PROCESSED"
          )
        ) ? (
          <ul className="mt-3 space-y-3">
            {data.recentRequests
              .filter((request) =>
                request.categories.some(
                  (category) => category.processingStatus === "PROCESSED"
                )
              )
              .map((request) => (
                <li
                  key={request.requestNumber}
                  className="rounded-lg border p-3"
                >
                  <Link
                    href={`/operator/requests/${encodeURIComponent(request.requestNumber)}#recycling-breakdown`}
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    {request.requestNumber}<DemoBadge record={request} />
                  </Link>
                  <CategoryLines request={request} />
                </li>
              ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No recycling breakdowns in recent collection activity.
          </p>
        )}
      </div>
    </Card>
  )
}

function QuickActions() {
  const actions = [
    {
      href: "/operator/requests",
      label: "Assigned pickup requests",
      icon: ClipboardList,
    },
    {
      href: "/operator/schedule",
      label: "Pickup schedule",
      icon: CalendarDays,
    },
    { href: "/operator/history", label: "Collection history", icon: Scale },
    { href: "/operator/profile", label: "Operator profile", icon: UserRound },
  ]
  return (
    <section
      aria-label="Quick actions"
      className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"
    >
      {actions.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-auto min-h-12 justify-between px-3 text-left whitespace-normal"
          )}
        >
          <span className="flex items-center gap-2">
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ))}
    </section>
  )
}

export function OperatorOverviewLoading() {
  return (
    <div aria-label="Loading operator dashboard" className="space-y-5">
      <Skeleton className="h-44 rounded-2xl" />
      <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  )
}

export async function OperatorOverviewData() {
  let data: Awaited<ReturnType<typeof getOperatorDashboard>>
  try {
    data = await getOperatorDashboard()
  } catch {
    return (
      <Card>
        <ErrorState
          title="Operator overview unavailable"
          description="We couldn’t load your assigned dashboard information. Check your connection and try again."
          action={
            <Link
              href="/operator/dashboard"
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
    <div className="space-y-5">
      <Welcome data={data} />
      <QuickActions />
      <Statistics data={data} />
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <TodaySchedule requests={data.todaySchedule} />
        <RecentRequests requests={data.recentRequests} />
      </div>
      <CollectionProgress data={data} />
    </div>
  )
}
