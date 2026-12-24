import { apiErrorMessage } from "@/lib/customer-api"
import Link from "next/link"
import { Activity, CalendarDays, ChartNoAxesCombined, Clock3, Leaf, Recycle, Users, Wallet } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { AnalyticsExports } from "@/components/admin/analytics-exports"
import { getAdminAnalytics, type AnalyticsData, type AnalyticsFilters } from "@/lib/admin-analytics"

const money = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 })
const amount = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })
function MetricCards({ data }: { data: AnalyticsData["overview"] }) {
  const cards = [
    ["Registered customers", data.totalCustomers.toLocaleString("en-BD"), `${data.activeCustomers.toLocaleString("en-BD")} active`, Users],
    ["Operators", data.totalOperators.toLocaleString("en-BD"), `${data.activeOperators.toLocaleString("en-BD")} active`, Activity],
    ["Pickup requests", data.totalPickupRequests.toLocaleString("en-BD"), `${data.completedPickupRequests.toLocaleString("en-BD")} completed · ${data.pendingPickupRequests.toLocaleString("en-BD")} pending`, ChartNoAxesCombined],
    ["Actual waste collected", `${amount.format(data.totalCollectedWeight)} kg`, "Verified actual weights", Recycle],
    ["Recyclable waste", `${amount.format(data.totalRecyclableWeight)} kg`, `${amount.format(data.recyclingRate)}% of actual collected weight`, Leaf],
    ["Verified revenue", money.format(data.totalVerifiedRevenue), "Paid with a verification timestamp", Wallet],
  ] as const
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label, value, helper, Icon]) => <Card key={label} className="flex min-w-0 items-start gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><div className="min-w-0"><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 truncate text-xl font-extrabold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{helper}</p></div></Card>)}</div>
}
function HorizontalBars({ title, subtitle, rows, label, value, format = (number: number) => number.toLocaleString("en-BD"), unit }: { title: string; subtitle: string; rows: { name: string; value: number }[]; label: string; value: string; format?: (number: number) => string; unit?: string }) {
  const max = Math.max(...rows.map((row) => row.value), 1)
  return <Card className="p-5"><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>{rows.length ? <div className="mt-4 space-y-3">{rows.slice(0, 8).map((row) => <div aria-label={`${row.name}: ${format(row.value)}${unit ? ` ${unit}` : ""} ${value}`} key={row.name}><div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate font-medium">{row.name}</span><span className="whitespace-nowrap text-muted-foreground">{format(row.value)}{unit ? ` ${unit}` : ""}</span></div><div className="h-2 rounded-full bg-muted"><div aria-hidden="true" className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, row.value / max * 100)}%` }} /></div></div>)}</div> : <div className="mt-4"><EmptyState title={`No ${label} data`} description="This view will populate when matching records are available in this date range." /></div>}</Card>
}
function DailyBars({ title, subtitle, rows, kind }: { title: string; subtitle: string; rows: { date: string; value: number }[]; kind: "count" | "money" | "weight" }) {
  const max = Math.max(...rows.map((row) => row.value), 1)
  const formatted = (value: number) => kind === "money" ? money.format(value) : kind === "weight" ? `${amount.format(value)} kg` : `${value} requests`
  return <Card className="p-5"><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>{rows.length ? <><div className="mt-5 flex min-h-40 items-end gap-1 overflow-x-auto border-b pb-1">{rows.map((row) => <div className="flex min-w-4 flex-1 flex-col items-center justify-end gap-1" key={row.date}><div aria-label={`${row.date}: ${formatted(row.value)}`} className="w-full max-w-6 rounded-t-sm bg-primary" style={{ height: `${Math.max(row.value > 0 ? 3 : 0, row.value / max * 105)}px` }} /><span className="text-[9px] text-muted-foreground [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb]">{row.date.slice(5)}</span></div>)}</div><p className="mt-2 text-xs text-muted-foreground">{kind === "money" ? "Verified revenue (BDT)" : kind === "weight" ? "Recorded weight (KG)" : "Pickup requests"}</p></> : <div className="mt-4"><EmptyState title="No trend data for this range" description="Daily results will appear when records exist for the selected period." /></div>}</Card>
}
export function AnalyticsLoading() { return <div className="mt-6 space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton className="h-24" key={index} />)}</div><div className="grid gap-4 xl:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div> }
export async function AnalyticsDashboard({ filters }: { filters: AnalyticsFilters }) {
  let data: AnalyticsData
  try { data = await getAdminAnalytics(filters) } catch (error) { return <div className="mt-6"><ErrorState title="Analytics could not be loaded" description={apiErrorMessage(error)} action={<Link className={buttonVariants({ variant: "outline" })} href={`/admin/analytics?period=${filters.period}`}>Retry</Link>} /></div> }
  return (
    <div className="mt-6 space-y-5">
      {data.isDemo && <p className="text-sm font-semibold text-muted-foreground">Demo report. All payments and verification dates are simulated.</p>}
      <Card className="p-4 sm:p-5">
        <form action="/admin/analytics" className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label><span className="mb-1 block text-xs font-semibold text-muted-foreground">Reporting period</span><Select name="period" defaultValue={filters.period}><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="year">This year</option><option value="custom">Custom date range</option></Select></label>
          <label className="relative"><span className="mb-1 block text-xs font-semibold text-muted-foreground">From</span><CalendarDays aria-hidden="true" className="absolute left-3 top-9 size-4 text-muted-foreground" /><Input className="pl-9" name="from" type="date" defaultValue={filters.from} /></label>
          <label><span className="mb-1 block text-xs font-semibold text-muted-foreground">To</span><Input name="to" type="date" defaultValue={filters.to} /></label>
          <button className={buttonVariants()} type="submit">Update analytics</button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">Selected activity: {data.range.from} through {data.range.to} (Bangladesh local dates). Registered account totals are current; activity and revenue use this period.</p>
      </Card>
      <MetricCards data={data.overview} />
      <div className="grid gap-4 xl:grid-cols-2">
        <DailyBars title="Pickup requests over time" subtitle="Requests created per day in the selected period." rows={data.requests.trend.map((item) => ({ date: item.date, value: item.count }))} kind="count" />
        <HorizontalBars title="Requests by status" subtitle={`${data.requests.outcomes.completed} completed · ${data.requests.outcomes.rejected} rejected · ${data.requests.outcomes.cancelled} cancelled`} rows={data.requests.byStatus.map((item) => ({ name: item.status.replaceAll("_", " "), value: item.count }))} label="request status" value="count" />
        <HorizontalBars title="Requests by waste category" subtitle="Requested category lines from pickup requests created in this period." rows={data.requests.byCategory.map((item) => ({ name: item.category, value: item.requests }))} label="category" value="category lines" />
        <HorizontalBars title="Requests by service area" subtitle="Pickup requests grouped by saved service area." rows={data.requests.byServiceArea.map((item) => ({ name: item.serviceArea, value: item.requests }))} label="service area" value="requests" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DailyBars title="Monthly actual collection" subtitle="Actual collected weight by recorded collection month." rows={data.collections.monthly.map((item) => ({ date: item.month, value: item.actualWeight }))} kind="weight" />
        <DailyBars title="Monthly recyclable contribution" subtitle="Balanced recyclable weight by recorded collection month." rows={data.collections.monthly.map((item) => ({ date: item.month, value: item.recyclableWeight }))} kind="weight" />
        <HorizontalBars title="Waste collected by category" subtitle="Only actual weights from requests with a recorded COLLECTED event." rows={data.collections.categories.map((item) => ({ name: item.category, value: item.actualWeight }))} label="collection" value="weight" format={(value) => amount.format(value)} unit="kg" />
        <HorizontalBars title="Recyclable vs non-recyclable by category" subtitle="Only valid splits that equal actual collected weight to two decimals." rows={data.collections.categories.flatMap((item) => [{ name: `${item.category} · recyclable`, value: item.recyclableWeight }, { name: `${item.category} · non-recyclable`, value: item.nonRecyclableWeight }])} label="recycling" value="weight" format={(value) => amount.format(value)} unit="kg" />
        <HorizontalBars title="Collected waste by service area" subtitle="Actual weight from verified collection events." rows={data.collections.byServiceArea.map((item) => ({ name: item.serviceArea, value: item.actualWeight }))} label="area collection" value="weight" format={(value) => amount.format(value)} unit="kg" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DailyBars title="Verified daily revenue" subtitle={`${data.payments.successfulCount} successful verified transactions in period.`} rows={data.payments.daily.map((item) => ({ date: item.date, value: item.amount }))} kind="money" />
        <HorizontalBars title="Monthly verified revenue" subtitle="Revenue from successful payments with server verification timestamps." rows={data.payments.monthly.map((item) => ({ name: item.month, value: item.amount }))} label="monthly revenue" value="amount" format={(value) => money.format(value)} />
        <HorizontalBars title="Revenue by payment method" subtitle="Verified PAID transactions only." rows={data.payments.byMethod.map((item) => ({ name: item.method, value: item.amount }))} label="payment method" value="amount" format={(value) => money.format(value)} />
        <HorizontalBars title="Operator collection performance" subtitle={`${data.operators.assignedRequests} assigned requests in period · average ${amount.format(data.operators.total ? data.operators.performance.reduce((sum, operator) => sum + operator.completedRequestCount, 0) / data.operators.total : 0)} completed requests per registered operator. Compare workload and collected weight together.`} rows={data.operators.performance.map((item) => ({ name: `${item.name} · ${item.completedRequestCount}/${item.assignedRequestCount} completed`, value: item.actualCollectedWeight }))} label="operator" value="weight" format={(value) => amount.format(value)} unit="kg" />
      </div>
      <Card className="p-5">
        <h2 className="text-lg font-bold">Customer activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">Registration and request participation counts in this period. No customer-level personal information is shown.</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="rounded-lg bg-secondary/50 p-3"><dt className="text-xs text-muted-foreground">New registrations</dt><dd className="mt-1 text-lg font-extrabold">{data.customers.registrations.reduce((sum, item) => sum + item.count, 0)}</dd></div>
          <div className="rounded-lg bg-secondary/50 p-3"><dt className="text-xs text-muted-foreground">Customers with requests</dt><dd className="mt-1 text-lg font-extrabold">{data.customers.withRequests}</dd></div>
          <div className="rounded-lg bg-secondary/50 p-3"><dt className="text-xs text-muted-foreground">With completed request</dt><dd className="mt-1 text-lg font-extrabold">{data.customers.withCompletedRequests}</dd></div>
          <div className="rounded-lg bg-secondary/50 p-3"><dt className="text-xs text-muted-foreground">Repeat request customers</dt><dd className="mt-1 text-lg font-extrabold">{data.customers.repeatRequestCustomers}</dd></div>
        </dl>
        <div className="mt-4"><HorizontalBars title="New customer registrations" subtitle="Registrations by date." rows={data.customers.registrations.map((item) => ({ name: item.date, value: item.count }))} label="registrations" value="customers" /></div>
      </Card>
      <Card className="space-y-3 p-4 sm:p-5">
        <div><h2 className="text-lg font-bold">Download reports</h2><p className="mt-1 text-sm text-muted-foreground">CSV files contain aggregate report rows for {data.range.from} through {data.range.to}; no customer contacts or gateway details.</p></div>
        <AnalyticsExports data={data} />
      </Card>
      <Card className="p-4 text-sm text-muted-foreground">
        <div className="flex items-start gap-2"><Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" /><p>Average request completion time: {data.requests.averageCompletionHours === null ? "Not available from recorded timestamps" : `${amount.format(data.requests.averageCompletionHours)} hours`} ({data.requests.completionSampleSize} completed requests with valid start and completion timestamps).</p></div>
        <p className="mt-2">No environmental conversion estimates are included. Actual and estimated weight metrics remain separate.</p>
      </Card>
    </div>
  )
}
