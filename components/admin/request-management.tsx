import { DemoBadge } from "@/components/ui/demo-badge"
import { apiErrorMessage } from "@/lib/customer-api"
import Link from "next/link"
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  Search,
  Truck,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getAdminRequests,
  type AdminRequest,
  type AdminRequestFilters,
  type AdminRequestList,
  type AdminRequestStatus,
} from "@/lib/admin-requests"

const money = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})
const date = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const statuses: readonly AdminRequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
]

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (char) => char.toUpperCase())
}

export function AdminRequestStatusBadge({ status }: { status: AdminRequestStatus }) {
  const variant =
    status === "REJECTED" || status === "CANCELLED"
      ? "danger"
      : status === "PAID" || status === "COMPLETED" || status === "COLLECTED"
        ? "success"
        : status === "REQUESTED" || status === "AWAITING_PAYMENT"
          ? "warning"
          : "accent"
  return <Badge variant={variant}>{statusLabel(status)}</Badge>
}

function paymentBadge(status?: AdminRequest["paymentStatus"]) {
  if (!status) return <span className="text-sm text-muted-foreground">Not recorded</span>
  const variant = status === "PAID" ? "success" : status === "FAILED" ? "danger" : status === "PENDING" ? "warning" : "neutral"
  return <Badge variant={variant}>{statusLabel(status)}</Badge>
}

function readableDate(value?: string) {
  if (!value) return "Not set"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "Not set" : date.format(parsed)
}

function totalWeight(request: AdminRequest, kind: "estimatedWeight" | "actualWeight") {
  const values = request.categories.flatMap((category) =>
    typeof category[kind] === "number" && Number.isFinite(category[kind])
      ? [category[kind] as number]
      : []
  )
  return values.length ? values.reduce((sum, value) => sum + value, 0) : null
}

function weightText(value: number | null) {
  return value === null ? "Not recorded" : `${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 }).format(value)} kg`
}

function RequestAmount({ request }: { request: AdminRequest }) {
  const amount = typeof request.finalFee === "number" ? request.finalFee : request.estimatedFee
  return (
    <span className="whitespace-nowrap">
      <span className="block font-bold">{typeof amount === "number" ? money.format(amount) : "Not recorded"}</span>
      <span className="text-xs text-muted-foreground">{typeof request.finalFee === "number" ? "Final" : "Estimated"}</span>
    </span>
  )
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: typeof ClipboardList
}) {
  return (
    <Card className="flex min-w-0 items-center gap-3 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-extrabold">{value.toLocaleString("en-BD")}</p>
      </div>
    </Card>
  )
}

function RequestCard({ request }: { request: AdminRequest }) {
  return (
    <article className="space-y-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/admin/requests/${encodeURIComponent(request.requestNumber)}`} className="font-extrabold text-primary underline-offset-4 hover:underline">
            {request.requestNumber}<DemoBadge record={request} />
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">Created {readableDate(request.createdAt)}</p>
        </div>
        <AdminRequestStatusBadge status={request.status} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">Customer</p>
          <p className="mt-1 truncate font-bold">{request.customer.name}</p>
          {request.pickup.phone && <p className="mt-0.5 text-sm text-muted-foreground">{request.pickup.phone}</p>}
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground">Waste categories</p>
          <p className="mt-1 text-sm font-semibold">{request.categories.map((item) => item.categoryName).join(", ") || "Not recorded"}</p>
          <p className="text-xs text-muted-foreground">Estimated {weightText(totalWeight(request, "estimatedWeight"))} · Actual {weightText(totalWeight(request, "actualWeight"))}</p>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><MapPin aria-hidden="true" className="size-3.5" />Pickup</p>
          <p className="mt-1 line-clamp-2 text-sm font-semibold">{request.pickup.address || "Address not recorded"}</p>
          <p className="text-xs text-muted-foreground">{request.pickup.serviceAreaName || "Service area not recorded"} · {request.pickup.scheduledDate || request.pickup.preferredDate || "No date"} {request.pickup.scheduledTime || request.pickup.preferredTime || ""}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <RequestAmount request={request} />
          <span className="text-muted-foreground">{request.operator?.name || "Unassigned"}</span>
        </div>
        <Link href={`/admin/requests/${encodeURIComponent(request.requestNumber)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Review request <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

function RequestTable({ requests }: { requests: AdminRequest[] }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table aria-label="Pickup requests" className="min-w-[1160px] w-full border-collapse text-left text-sm">
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="px-3 py-3 font-bold">Request</th>
            <th scope="col" className="px-3 py-3 font-bold">Customer</th>
            <th scope="col" className="px-3 py-3 font-bold">Category / weight</th>
            <th scope="col" className="px-3 py-3 font-bold">Pickup</th>
            <th scope="col" className="px-3 py-3 font-bold">Status</th>
            <th scope="col" className="px-3 py-3 font-bold">Operator</th>
            <th scope="col" className="px-3 py-3 font-bold">Amount</th>
            <th scope="col" className="px-3 py-3 font-bold">Created</th>
            <th scope="col" className="px-3 py-3 font-bold">Action</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id} className="border-b last:border-b-0">
              <td className="px-3 py-3 align-top">
                <Link href={`/admin/requests/${encodeURIComponent(request.requestNumber)}`} className="font-extrabold text-primary underline-offset-4 hover:underline">{request.requestNumber}<DemoBadge record={request} /></Link>
                <p className="mt-1 text-xs text-muted-foreground">{paymentBadge(request.paymentStatus)}</p>
              </td>
              <td className="max-w-44 px-3 py-3 align-top">
                <p className="truncate font-bold">{request.customer.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{request.pickup.phone || "Phone not recorded"}</p>
              </td>
              <td className="max-w-52 px-3 py-3 align-top">
                <p className="font-semibold">{request.categories.map((item) => item.categoryName).join(", ") || "Not recorded"}</p>
                <p className="mt-1 text-xs text-muted-foreground">Est {weightText(totalWeight(request, "estimatedWeight"))}</p>
                <p className="text-xs text-muted-foreground">Actual {weightText(totalWeight(request, "actualWeight"))}</p>
              </td>
              <td className="max-w-56 px-3 py-3 align-top">
                <p className="line-clamp-2">{request.pickup.address || "Address not recorded"}</p>
                <p className="mt-1 text-xs text-muted-foreground">{request.pickup.serviceAreaName || "Area not recorded"}</p>
                <p className="text-xs text-muted-foreground">{request.pickup.scheduledDate || request.pickup.preferredDate || "No date"} {request.pickup.scheduledTime || request.pickup.preferredTime || ""}</p>
              </td>
              <td className="px-3 py-3 align-top"><AdminRequestStatusBadge status={request.status} /></td>
              <td className="max-w-36 px-3 py-3 align-top">{request.operator?.name || <span className="text-muted-foreground">Unassigned</span>}</td>
              <td className="px-3 py-3 align-top"><RequestAmount request={request} /></td>
              <td className="whitespace-nowrap px-3 py-3 align-top">{readableDate(request.createdAt)}</td>
              <td className="px-3 py-3 align-top"><Link href={`/admin/requests/${encodeURIComponent(request.requestNumber)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function pageHref(filters: AdminRequestFilters, nextPage: number) {
  const query = new URLSearchParams()
  if (filters.search) query.set("search", filters.search)
  if (filters.status !== "ALL") query.set("status", filters.status)
  if (filters.category) query.set("category", filters.category)
  if (filters.serviceArea) query.set("serviceArea", filters.serviceArea)
  if (filters.from) query.set("from", filters.from)
  if (filters.to) query.set("to", filters.to)
  if (filters.sort !== "newest") query.set("sort", filters.sort)
  query.set("page", String(nextPage))
  return `/admin/requests?${query.toString()}`
}

function Pagination({ list, filters }: { list: AdminRequestList; filters: AdminRequestFilters }) {
  return (
    <nav aria-label="Request result pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-sm">
      <p className="text-muted-foreground">{list.total.toLocaleString("en-BD")} requests · page {list.page} of {list.totalPages}</p>
      <div className="flex gap-2">
        <Link aria-disabled={list.page <= 1} tabIndex={list.page <= 1 ? -1 : undefined} href={pageHref(filters, Math.max(1, list.page - 1))} className={buttonVariants({ variant: "outline", size: "sm" })}>Previous</Link>
        <Link aria-disabled={list.page >= list.totalPages} tabIndex={list.page >= list.totalPages ? -1 : undefined} href={pageHref(filters, Math.min(list.totalPages, list.page + 1))} className={buttonVariants({ variant: "outline", size: "sm" })}>Next</Link>
      </div>
    </nav>
  )
}

export function AdminRequestsLoading() {
  return (
    <div role="status" aria-label="Loading pickup requests" className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className="h-20" />)}
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

export async function AdminRequestsContent({ filters }: { filters: AdminRequestFilters }) {
  if (filters.from && filters.to && filters.from > filters.to)
    return <ErrorState title="Check the date range" description="Choose a start date on or before the end date." />

  let list: AdminRequestList
  try {
    list = await getAdminRequests(filters)
  } catch (error) {
    return <Card><ErrorState title="Pickup requests could not be loaded" description={apiErrorMessage(error)} action={<Link href="/admin/requests" className={buttonVariants({ variant: "outline" })}>Retry</Link>} /></Card>
  }

  const cards = [
    { label: "Total requests", value: list.stats.totalRequests, icon: ClipboardList },
    { label: "New requests", value: list.stats.newRequests, icon: Clock3 },
    { label: "Approved", value: list.stats.approvedRequests, icon: CheckCircle2 },
    { label: "Scheduled", value: list.stats.scheduledRequests, icon: CalendarClock },
    { label: "Collected", value: list.stats.collectedRequests, icon: Truck },
    { label: "Completed", value: list.stats.completedRequests, icon: CheckCircle2 },
    { label: "Rejected", value: list.stats.rejectedRequests, icon: XCircle },
  ]

  return (
    <div className="space-y-6">
      <section aria-label="Request statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {cards.map((item) => <SummaryCard key={item.label} {...item} />)}
      </section>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Pickup request queue</h2>
              <p className="mt-1 text-sm text-muted-foreground">Search and review real customer pickup requests.</p>
            </div>
            <span className="rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground">Updated from request records</span>
          </div>
          <form action="/admin/requests" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(13rem,1.5fr)_minmax(10rem,.8fr)_minmax(10rem,.8fr)_minmax(10rem,.8fr)_minmax(8rem,.7fr)_minmax(8rem,.7fr)_auto]">
            <label className="relative min-w-0">
              <span className="sr-only">Search request or customer</span>
              <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input name="search" placeholder="Request ID or customer" defaultValue={filters.search} className="pl-9" />
            </label>
            <label><span className="sr-only">Request status</span><Select name="status" defaultValue={filters.status}><option value="ALL">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</Select></label>
            <label><span className="sr-only">Waste category</span><Select name="category" defaultValue={filters.category}><option value="">All categories</option>{list.filters.categories.map((category) => <option key={category} value={category}>{category}</option>)}</Select></label>
            <label><span className="sr-only">Service area</span><Select name="serviceArea" defaultValue={filters.serviceArea}><option value="">All service areas</option>{list.filters.serviceAreas.map((area) => <option key={area} value={area}>{area}</option>)}</Select></label>
            <label><span className="sr-only">Created from date</span><Input type="date" name="from" aria-label="Created from date" defaultValue={filters.from} /></label>
            <label><span className="sr-only">Created to date</span><Input type="date" name="to" aria-label="Created to date" defaultValue={filters.to} /></label>
            <button type="submit" className={buttonVariants({ size: "lg" })}>Apply</button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">Date filters use request creation date.</p>
            <form action="/admin/requests" className="flex items-center gap-2">
              {filters.search && <input type="hidden" name="search" value={filters.search} />}
              {filters.status !== "ALL" && <input type="hidden" name="status" value={filters.status} />}
              {filters.category && <input type="hidden" name="category" value={filters.category} />}
              {filters.serviceArea && <input type="hidden" name="serviceArea" value={filters.serviceArea} />}
              {filters.from && <input type="hidden" name="from" value={filters.from} />}
              {filters.to && <input type="hidden" name="to" value={filters.to} />}
              <label htmlFor="request-sort" className="text-xs text-muted-foreground">Sort by</label>
              <Select id="request-sort" name="sort" defaultValue={filters.sort} className="min-h-9 text-xs" aria-label="Sort requests">
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
              </Select>
              <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>Sort</button>
            </form>
          </div>
        </div>
        {list.requests.length ? (
          <>
            <RequestTable requests={list.requests} />
            <div className="grid gap-3 p-4 md:hidden">{list.requests.map((request) => <RequestCard key={request.id} request={request} />)}</div>
            {list.totalPages > 1 && <Pagination list={list} filters={filters} />}
          </>
        ) : (
          <EmptyState title={filters.search || filters.status !== "ALL" || filters.category || filters.serviceArea || filters.from || filters.to ? "No matching requests" : "No pickup requests yet"} description="No request records matched these filters. Customer submissions will appear here when they are saved." />
        )}
      </section>
    </div>
  )
}
