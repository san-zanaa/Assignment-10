import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  RotateCcw,
  TimerOff,
} from "lucide-react"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getOperatorSchedule,
  moveScheduleDate,
  scheduleHref,
  scheduleRange,
  type OperatorScheduleData,
  type OperatorScheduleFilters,
  type OperatorScheduleItem,
} from "@/lib/operator-schedule"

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

const fullDate = new Intl.DateTimeFormat("en-BD", {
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
const monthFormat = new Intl.DateTimeFormat("en-BD", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const dayLetter = new Intl.DateTimeFormat("en-BD", {
  weekday: "short",
  timeZone: "UTC",
})
const weight = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })

function dateValue(value: string) {
  return new Date(`${value}T12:00:00+06:00`)
}

function dateLabel(value: string | null) {
  if (!value) return "Date not recorded"
  const parsed = dateValue(value.slice(0, 10))
  return Number.isNaN(parsed.getTime())
    ? "Date not recorded"
    : shortDate.format(parsed)
}

function scheduleDate(item: OperatorScheduleItem) {
  if (item.scheduledDate) return item.scheduledDate.slice(0, 10)
  if (!item.scheduledAt) return ""
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date(item.scheduledAt))
      .map(({ type, value }) => [type, value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function statusText(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase())
}

function categoryText(item: OperatorScheduleItem) {
  return (
    item.categories.map((category) => category.categoryName).join(", ") ||
    "Category not recorded"
  )
}

function estimatedWeight(item: OperatorScheduleItem) {
  const total = item.categories.reduce(
    (sum, category) => sum + (category.estimatedWeight ?? 0),
    0
  )
  return `${weight.format(total)} kg estimated`
}

function Stats({ data }: { data: OperatorScheduleData }) {
  const items = [
    {
      label: "Today’s scheduled pickups",
      value: data.stats.scheduledToday,
      icon: CalendarDays,
    },
    {
      label: "Upcoming pickups",
      value: data.stats.upcomingPickups,
      icon: Clock3,
    },
    {
      label: "Completed pickups today",
      value: data.stats.completedPickupsToday,
      icon: CheckCircle2,
    },
    {
      label: "Pending pickups",
      value: data.stats.pendingPickups,
      icon: PackageCheck,
    },
    {
      label: "Overdue pickups",
      value: data.stats.overduePickups,
      icon: TimerOff,
    },
  ]
  return (
    <section
      aria-label="Pickup schedule overview"
      className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-5"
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

function ScheduleLink({
  item,
  compact = false,
}: {
  item: OperatorScheduleItem
  compact?: boolean
}) {
  return (
    <Link
      href={`/operator/requests/${encodeURIComponent(item.requestNumber)}`}
      className={`block min-w-0 rounded-lg border bg-card p-2.5 text-left transition-colors hover:border-primary hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${compact ? "text-xs" : "text-sm"}`}
    >
      <span className="flex flex-wrap items-center justify-between gap-1">
        <span className="font-extrabold text-primary">
          {item.requestNumber}<DemoBadge record={item} />
        </span>
        <RequestStatusBadge status={item.status} />
      </span>
      <span className="mt-1 block break-words font-semibold">
        {item.customerName}
      </span>
      <span className="mt-0.5 block break-words text-muted-foreground">
        {item.scheduledTime || "Time not recorded"} · {categoryText(item)}
      </span>
    </Link>
  )
}

function MonthCalendar({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  const range = scheduleRange(filters)
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(`${range.from}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    const value = date.toISOString().slice(0, 10)
    return {
      value,
      day: date.getUTCDate(),
      inMonth: value.slice(0, 7) === filters.date.slice(0, 7),
    }
  })
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 1, 1 + index))
    return dayLetter.format(date)
  })
  return (
    <div className="overflow-x-auto rounded-xl border">
      <div className="grid min-w-[70rem] grid-cols-7 border-b bg-muted/50">
        {weekdays.map((label) => (
          <div
            key={label}
            className="px-1 py-2 text-center text-xs font-bold text-muted-foreground sm:px-2 sm:py-3"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid min-w-[70rem] grid-cols-7">
        {cells.map((cell) => {
          const events = data.events.filter(
            (item) => scheduleDate(item) === cell.value
          )
          const isToday = data.today === cell.value
          const isSelected = filters.date === cell.value
          return (
            <div
              key={cell.value}
              className={`min-h-24 min-w-0 border-r border-b p-1 last:border-r-0 sm:min-h-32 sm:p-2 ${cell.inMonth ? "bg-card" : "bg-muted/30"} ${isSelected ? "ring-2 ring-primary ring-inset" : ""}`}
            >
              <Link
                href={scheduleHref(filters, { view: "day", date: cell.value })}
                aria-label={`View schedule for ${dateLabel(cell.value)}`}
                className={`grid size-7 place-items-center rounded-full text-xs font-bold ${isToday ? "bg-primary text-primary-foreground" : cell.inMonth ? "text-foreground" : "text-muted-foreground"}`}
              >
                {cell.day}
              </Link>
              <div className="mt-1 grid gap-1">
                {events.map((item) => (
                  <ScheduleLink key={item.requestNumber} item={item} compact />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WeekCalendar({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  const range = scheduleRange(filters)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${range.from}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    const value = date.toISOString().slice(0, 10)
    return {
      value,
      title: fullDate.format(dateValue(value)),
      events: data.events.filter((item) => scheduleDate(item) === value),
    }
  })
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {days.map((day) => (
        <section
          key={day.value}
          className={`min-w-0 rounded-xl border p-2.5 ${day.value === data.today ? "border-primary bg-secondary/50" : "bg-card"}`}
        >
          <Link
            href={scheduleHref(filters, { view: "day", date: day.value })}
            className="flex items-center justify-between gap-2 rounded-md font-bold hover:text-primary"
          >
            <span className="truncate text-xs sm:text-sm">{day.title}</span>
            {day.value === data.today && (
              <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
                Today
              </span>
            )}
          </Link>
          <div className="mt-2 grid gap-2">
            {day.events.length ? (
              day.events.map((item) => (
                <ScheduleLink key={item.requestNumber} item={item} compact />
              ))
            ) : (
              <p className="px-1 py-3 text-xs text-muted-foreground">
                No pickups
              </p>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}

function DayCalendar({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  const events = data.events.filter(
    (item) => scheduleDate(item) === filters.date
  )
  return events.length ? (
    <ol className="divide-y rounded-xl border bg-card">
      {events.map((item) => (
        <li
          key={item.requestNumber}
          className="grid gap-2 p-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-4 sm:p-4"
        >
          <span className="text-sm font-extrabold text-primary">
            {item.scheduledTime || "Time unset"}
          </span>
          <ScheduleLink item={item} />
        </li>
      ))}
    </ol>
  ) : (
    <EmptyState
      title="No pickups scheduled for this day"
      description="Scheduled pickups for the selected date will appear here."
    />
  )
}

function Calendar({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  const range = scheduleRange(filters)
  const title =
    filters.view === "day"
      ? fullDate.format(dateValue(filters.date))
      : filters.view === "week"
        ? `${dateLabel(range.from)} – ${dateLabel(range.to)}`
        : monthFormat.format(dateValue(`${filters.date.slice(0, 7)}-01`))
  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">Pickup calendar</h2>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">
            {title}
          </p>
        </div>
        <div className="flex rounded-lg border bg-background p-1">
          {(["day", "week", "month"] as const).map((view) => (
            <Link
              key={view}
              aria-current={filters.view === view ? "page" : undefined}
              href={scheduleHref(filters, { view })}
              className={`rounded-md px-3 py-2 text-xs font-bold capitalize ${filters.view === view ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {view}
            </Link>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Link
            aria-label="Previous date range"
            href={scheduleHref(filters, {
              date: moveScheduleDate(filters, -1),
            })}
            className={buttonVariants({ variant: "outline", size: "icon" })}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Link>
          <Link
            aria-label="Next date range"
            href={scheduleHref(filters, { date: moveScheduleDate(filters, 1) })}
            className={buttonVariants({ variant: "outline", size: "icon" })}
          >
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href={scheduleHref(filters, { date: data.today })}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Today
          </Link>
        </div>
        <form action="/operator/schedule" className="flex items-center gap-2">
          <input type="hidden" name="view" value={filters.view} />
          <input type="hidden" name="status" value={filters.status} />
          <input type="hidden" name="upcomingDate" value={filters.upcomingDate} />
          <label>
            <span className="sr-only">Go to date</span>
            <Input type="date" name="date" defaultValue={filters.date} />
          </label>
          <button
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Go
          </button>
        </form>
      </div>
      <div className="p-2 sm:p-4">
        {filters.view === "month" && (
          <p className="mb-2 text-xs text-muted-foreground">
            Scroll across the calendar to view all seven days.
          </p>
        )}
        {filters.view === "month" ? (
          <MonthCalendar data={data} filters={filters} />
        ) : filters.view === "week" ? (
          <WeekCalendar data={data} filters={filters} />
        ) : (
          <DayCalendar data={data} filters={filters} />
        )}
      </div>
    </Card>
  )
}

function DailySchedule({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  const items = data.events.filter(
    (item) => scheduleDate(item) === filters.date
  )
  return (
    <Card id="daily-schedule" className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">Daily schedule</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {fullDate.format(dateValue(filters.date))} · sorted by pickup time
          </p>
        </div>
        <div className="flex items-center gap-2">
          {([-1, 1] as const).map((direction) => (
            <Link
              key={direction}
              aria-label={direction === -1 ? "Previous day" : "Next day"}
              href={scheduleHref(filters, { view: "day", date: moveScheduleDate({ ...filters, view: "day" }, direction) }) + "#daily-schedule"}
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              {direction === -1 ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
            </Link>
          ))}
          <Link href={scheduleHref(filters, { view: "day", date: data.today }) + "#daily-schedule"} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Today
          </Link>
        </div>
      </div>
      {items.length ? (
        <ol className="divide-y">
          {items.map((item) => (
            <li
              key={item.requestNumber}
              className="grid gap-3 p-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-start sm:p-5"
            >
              <div className="text-sm font-extrabold text-primary">
                {item.scheduledTime || "Time unset"}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/operator/requests/${encodeURIComponent(item.requestNumber)}`}
                    className="font-extrabold text-primary underline-offset-4 hover:underline"
                  >
                    {item.requestNumber}<DemoBadge record={item} />
                  </Link>
                  <RequestStatusBadge status={item.status} />
                </div>
                <p className="mt-1 text-sm font-semibold">
                  {item.customerName}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.customerPhone || "Contact not recorded"} ·{" "}
                  {categoryText(item)} · {estimatedWeight(item)}
                </p>
                <p className="mt-2 flex items-start gap-1.5 text-sm">
                  <MapPin
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  {item.pickupAddress || "Address not recorded"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.serviceAreaName || "Service area not recorded"}
                </p>
              </div>
              <Link
                href={`/operator/requests/${encodeURIComponent(item.requestNumber)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Details <ArrowRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className="p-3 sm:p-5">
          <EmptyState
            title="No pickups scheduled for this day"
            description="The selected date has no scheduled requests assigned to you."
          />
        </div>
      )}
    </Card>
  )
}

function UpcomingList({
  data,
  filters,
}: {
  data: OperatorScheduleData
  filters: OperatorScheduleFilters
}) {
  return (
    <Card id="upcoming-pickups" className="min-w-0 overflow-hidden">
      <div className="border-b p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">Upcoming assigned pickups</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Scheduled pickups assigned to you, ordered by time.
        </p>
      </div>
      <form
        action="/operator/schedule"
        className="grid gap-3 border-b p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <input type="hidden" name="view" value={filters.view} />
        <input type="hidden" name="date" value={filters.date} />
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Pickup date</span>
          <Input
            type="date"
            name="upcomingDate"
            defaultValue={filters.upcomingDate}
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Request status</span>
          <Select name="status" defaultValue={filters.status}>
            <option value="ALL">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusText(status)}
              </option>
            ))}
          </Select>
        </label>
        <button className={buttonVariants({ size: "sm" })}>
          Apply filters
        </button>
      </form>
      {data.upcoming.length ? (
        <ul className="divide-y">
          {data.upcoming.map((item) => (
            <li
              key={item.requestNumber}
              className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5"
            >
              <div className="min-w-0">
                <Link
                  href={`/operator/requests/${encodeURIComponent(item.requestNumber)}`}
                  className="font-extrabold text-primary underline-offset-4 hover:underline"
                >
                  {item.requestNumber}<DemoBadge record={item} />
                </Link>
                <p className="mt-1 text-sm font-semibold">
                  {item.customerName}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {dateLabel(scheduleDate(item))} ·{" "}
                  {item.scheduledTime || "Time unset"} · {categoryText(item)}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {item.pickupAddress || "Address not recorded"}
                </p>
              </div>
              <RequestStatusBadge status={item.status} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="p-3 sm:p-5">
          <EmptyState
            title="No upcoming pickups"
            description="There are no scheduled pickups matching these filters."
          />
        </div>
      )}
      {data.upcomingTotal > data.upcoming.length && (
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">
          Showing the next {data.upcoming.length} of {data.upcomingTotal}{" "}
          matching pickups.
        </p>
      )}
    </Card>
  )
}

export function OperatorScheduleLoading() {
  return (
    <div
      role="status"
      aria-label="Loading operator schedule"
      className="space-y-5"
    >
      <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-[34rem]" />
      <Skeleton className="h-72" />
    </div>
  )
}

export async function OperatorScheduleView({
  filters,
}: {
  filters: OperatorScheduleFilters
}) {
  let data: OperatorScheduleData
  try {
    data = await getOperatorSchedule(filters)
  } catch {
    return (
      <Card>
        <ErrorState
          title="Pickup schedule unavailable"
          description="We couldn’t load your assigned schedule. Check your connection and try again."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/operator/schedule"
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
      <Stats data={data} />
      <Calendar data={data} filters={filters} />
      <DailySchedule data={data} filters={filters} />
      <UpcomingList data={data} filters={filters} />
    </div>
  )
}
