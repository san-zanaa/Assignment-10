import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import { ArrowRight, CalendarDays, MapPin, Search } from "lucide-react"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  collectionHistoryHref,
  collectionHistoryStatuses,
  getCollectionHistory,
  type CollectionHistoryData,
  type CollectionHistoryFilters,
  type CollectionHistoryRecord,
} from "@/lib/operator-history"

const weightFormat = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
})
const dateFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const collectionFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
})
function weightText(value?: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${weightFormat.format(value)} kg`
    : "Not recorded"
}
function dateText(value: string | null, format = dateFormat) {
  if (!value) return "Not recorded"
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? format.format(date) : "Not recorded"
}
function statusText(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase())
}

function HistoryFilters({
  filters,
  categories,
}: {
  filters: CollectionHistoryFilters
  categories: string[]
}) {
  const options =
    filters.category && !categories.includes(filters.category)
      ? [...categories, filters.category]
      : categories
  return (
    <Card className="p-4 sm:p-5">
      <form
        action="/operator/history"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Search requests</span>
          <span className="relative">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              className="pl-9"
              name="search"
              maxLength={100}
              defaultValue={filters.search}
              placeholder="Request ID or customer"
            />
          </span>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Waste category</span>
          <Select name="category" defaultValue={filters.category}>
            <option value="">All categories</option>
            {options.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Request status</span>
          <Select name="status" defaultValue={filters.status}>
            <option value="ALL">All collection statuses</option>
            {collectionHistoryStatuses.map((status) => (
              <option key={status} value={status}>
                {statusText(status)}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Collected from</span>
          <Input type="date" name="from" defaultValue={filters.from} />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Collected to</span>
          <Input type="date" name="to" defaultValue={filters.to} />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          <span>Sort by collection date</span>
          <Select name="sort" defaultValue={filters.sort}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </label>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-3">
          <button type="submit" className={buttonVariants()}>
            Apply filters
          </button>
          <Link
            href="/operator/history"
            className={buttonVariants({ variant: "outline" })}
          >
            Clear all filters
          </Link>
        </div>
      </form>
    </Card>
  )
}

function HistoryRecord({ record }: { record: CollectionHistoryRecord }) {
  const href = `/operator/requests/${encodeURIComponent(record.requestNumber)}?view=history`
  return (
    <article className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={href}
            className="font-extrabold break-words text-primary underline-offset-4 hover:underline"
          >
            {record.requestNumber}<DemoBadge record={record} />
          </Link>
          <p className="mt-1 text-sm font-semibold break-words">
            {record.customerName}
          </p>
        </div>
        <RequestStatusBadge status={record.status} />
      </div>
      <div className="mt-4 grid gap-3 rounded-lg border bg-background p-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <MapPin aria-hidden="true" className="size-4 shrink-0" /> Pickup
            location
          </p>
          <p className="mt-1 text-sm break-words">
            {record.pickupAddress || record.serviceAreaName || "Not recorded"}
          </p>
          {record.pickupAddress && record.serviceAreaName && (
            <p className="mt-1 text-xs break-words text-muted-foreground">
              {record.serviceAreaName}
            </p>
          )}
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0" />{" "}
            Scheduled pickup
          </p>
          <p className="mt-1 text-sm">
            {dateText(record.scheduledDate)}
            {record.scheduledTime ? ` · ${record.scheduledTime}` : ""}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground">
            Actual collection
          </p>
          <p className="mt-1 text-sm font-bold">
            {dateText(record.collectionDate, collectionFormat)}
          </p>
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-lg border">
        {record.categories.length ? (
          <>
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_1fr] gap-3 border-b bg-muted p-3 text-xs font-semibold text-muted-foreground lg:grid">
              <span>Waste category</span>
              <span>Estimated</span>
              <span>Actual collected</span>
              <span>Recyclable</span>
              <span>Non-recyclable</span>
            </div>
            <ul className="divide-y">
              {record.categories.map((category, index) => (
                <li
                  key={`${category.categoryName}-${index}`}
                  className="grid min-w-0 grid-cols-2 gap-3 p-3 text-sm lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr]"
                >
                  <p className="col-span-2 min-w-0 font-bold break-words lg:col-span-1">
                    {category.categoryName}
                  </p>
                  {(
                    [
                      ["Estimated", category.estimatedWeight],
                      ["Actual collected", category.actualWeight],
                      ["Recyclable", category.recyclableWeight],
                      ["Non-recyclable", category.nonRecyclableWeight],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <p className="text-xs text-muted-foreground lg:sr-only">
                        {label}
                      </p>
                      <p
                        className={`mt-1 break-words lg:mt-0 ${label === "Actual collected" ? "font-bold" : ""}`}
                      >
                        {weightText(value)}
                      </p>
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="p-3 text-sm text-muted-foreground">
            No waste categories recorded.
          </p>
        )}
      </div>
      <div className="mt-4 flex justify-end">
        <Link
          href={href}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View collection details <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export function CollectionHistoryLoading() {
  return (
    <div
      role="status"
      aria-label="Loading collection history"
      className="space-y-3"
    >
      <Skeleton className="h-44" />
      <Skeleton className="h-56" />
      <Skeleton className="h-56" />
    </div>
  )
}

function HistoryPagination({
  filters,
  data,
}: {
  filters: CollectionHistoryFilters
  data: CollectionHistoryData
}) {
  if (data.totalPages <= 1 && data.page === 1) return null
  return (
    <nav
      aria-label="Collection history pages"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
    >
      <span className="text-sm text-muted-foreground">
        Page {data.page} of {data.totalPages}
      </span>
      <div className="flex flex-wrap gap-2">
        {data.page > 1 && (
          <Link
            href={collectionHistoryHref(
              filters,
              Math.min(data.page - 1, data.totalPages)
            )}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Previous
          </Link>
        )}
        {data.page < data.totalPages && (
          <Link
            href={collectionHistoryHref(filters, data.page + 1)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Next
          </Link>
        )}
      </div>
    </nav>
  )
}

export async function OperatorHistoryManagement({
  filters,
}: {
  filters: CollectionHistoryFilters
}) {
  if (filters.from && filters.to && filters.from > filters.to)
    return (
      <div className="space-y-4">
        <HistoryFilters filters={filters} categories={[]} />
        <Card>
          <ErrorState
            title="Invalid collection date range"
            description="The end date must be on or after the start date."
          />
        </Card>
      </div>
    )
  let data
  try {
    data = await getCollectionHistory(filters)
  } catch {
    return (
      <div className="space-y-4">
        <HistoryFilters filters={filters} categories={[]} />
        <Card>
          <ErrorState
            title="Collection history unavailable"
            description="We couldn’t load your collection records. Try again in a moment."
            action={
              <Link
                href={collectionHistoryHref(filters, filters.page)}
                className={buttonVariants({ variant: "outline" })}
              >
                Try again
              </Link>
            }
          />
        </Card>
      </div>
    )
  }
  const filtered = Boolean(
    filters.search ||
    filters.category ||
    filters.status !== "ALL" ||
    filters.from ||
    filters.to
  )
  return (
    <div className="space-y-4">
      <HistoryFilters filters={filters} categories={data.categories} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Collection records</h2>
        <p className="text-sm font-semibold text-muted-foreground">
          {data.total.toLocaleString("en-BD")} matching{" "}
          {data.total === 1 ? "record" : "records"}
        </p>
      </div>
      {data.records.length ? (
        <div className="space-y-3">
          {data.records.map((record) => (
            <HistoryRecord key={record.requestNumber} record={record} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            title={
              data.total
                ? "No records on this page"
                : filtered
                  ? "No matching collections"
                  : "No collection history yet"
            }
            description={
              data.total
                ? "Return to an available page to view your collections."
                : filtered
                  ? "Try changing the search or collection filters."
                  : "Your assigned pickups appear here after collection is recorded."
            }
            action={
              data.total ? (
                <Link
                  href={collectionHistoryHref(filters, 1)}
                  className={buttonVariants({ variant: "outline" })}
                >
                  First page
                </Link>
              ) : filtered ? (
                <Link
                  href="/operator/history"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </Card>
      )}
      <HistoryPagination filters={filters} data={data} />
    </div>
  )
}
