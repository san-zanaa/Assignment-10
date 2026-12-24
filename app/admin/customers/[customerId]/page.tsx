import { DemoBadge } from "@/components/ui/demo-badge"
import { apiErrorMessage } from "@/lib/customer-api"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CalendarDays, ClipboardList, Leaf, UserRound } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { CustomerAvatar } from "@/components/admin/customer-management"
import { CustomerNameEditor, CustomerStatusAction } from "@/components/admin/customer-actions"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getAdminCustomer, type AdminCustomerDetail } from "@/lib/admin-customers"

export const metadata: Metadata = { title: "Customer details | EcoCycle" }
const dateFormat = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })
const money = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT" })
function dateText(value?: string) {
  if (!value) return "Not tracked"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Not tracked" : dateFormat.format(date)
}

function CustomerDetails({ data }: { data: AdminCustomerDetail }) {
  const { customer, requests, recyclingImpact } = data
  const statusVariant = customer.status === "ACTIVE" ? "success" : customer.status === "BANNED" ? "danger" : "neutral"
  return <>
    <section className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
      <div className="flex min-w-0 items-center gap-4"><CustomerAvatar customer={customer} /><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer account</p><h1 className="mt-1 break-words text-2xl sm:text-3xl">{customer.name || "Unnamed customer"}<DemoBadge record={customer} /></h1><p className="mt-1 break-all text-sm text-muted-foreground">{customer.email}</p><Badge variant={statusVariant} className="mt-3">{customer.status === "BANNED" ? "Restricted" : customer.status === "ACTIVE" ? "Active" : "Inactive"}</Badge></div></div>
      <CustomerStatusAction customer={customer} />
    </section>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Total pickup requests" value={customer.totalRequests} icon={ClipboardList} />
      <Metric label="Completed requests" value={customer.completedRequests} icon={UserRound} />
      <Metric label="Cancelled or rejected" value={customer.cancelledOrRejected ?? 0} icon={ClipboardList} />
      <Metric label="Recyclable waste" value={`${recyclingImpact.recyclableWeight.toLocaleString("en-BD")} kg`} icon={Leaf} />
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.8fr)]">
      <Card className="p-5"><h2 className="text-lg font-bold">Profile information</h2><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted-foreground">Full name</dt><dd className="font-semibold">{customer.name || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Email address</dt><dd className="break-all">{customer.email || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Registered</dt><dd className="flex items-center gap-2"><CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />{dateText(customer.createdAt)}</dd></div><div><dt className="text-muted-foreground">Last account update</dt><dd>{dateText(customer.updatedAt)}</dd></div><div><dt className="text-muted-foreground">Customer ID</dt><dd className="break-all font-mono text-xs">{customer.id}</dd></div><div><dt className="text-muted-foreground">Pickup phone</dt><dd>{requests[0]?.pickupPhone || "Not recorded"}<span className="block text-xs text-muted-foreground">From latest pickup request</span></dd></div></dl><div className="mt-5 border-t pt-4"><CustomerNameEditor customer={customer} /></div></Card>
      <Card className="p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><Leaf aria-hidden="true" className="size-5 text-primary" />Verified recycling impact</h2><p className="mt-1 text-sm text-muted-foreground">Paid and completed requests with processed, balanced weights only.</p><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Collected</dt><dd className="font-bold">{recyclingImpact.totalCollectedWeight} kg</dd></div><div><dt className="text-muted-foreground">Recyclable</dt><dd className="font-bold">{recyclingImpact.recyclableWeight} kg</dd></div><div><dt className="text-muted-foreground">Non-recyclable</dt><dd className="font-bold">{recyclingImpact.nonRecyclableWeight} kg</dd></div><div><dt className="text-muted-foreground">Recycling rate</dt><dd className="font-bold">{recyclingImpact.recyclingRate}%</dd></div><div className="col-span-2"><dt className="text-muted-foreground">Verified collections</dt><dd className="font-bold">{recyclingImpact.completedCollections}</dd></div></dl><p className="mt-3 text-xs text-muted-foreground">No additional environmental conversion metrics are available.</p></Card>
    </div>
    <Card className="mt-4 overflow-hidden"><div className="border-b p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardList aria-hidden="true" className="size-5 text-primary" />Recent pickup requests</h2><p className="mt-1 text-sm text-muted-foreground">Latest 10 customer requests. Select an ID to open request management.</p></div>{requests.length ? <div className="divide-y">{requests.map((request) => <article key={request.requestNumber} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><Link href={`/admin/requests/${encodeURIComponent(request.requestNumber)}`} className="font-bold text-primary underline-offset-4 hover:underline">{request.requestNumber}</Link><p className="mt-1 text-sm">{request.categories.map((category) => `${category.categoryName || "Waste"}${typeof category.actualWeight === "number" ? ` · ${category.actualWeight} kg actual` : typeof category.estimatedWeight === "number" ? ` · ${category.estimatedWeight} kg estimated` : ""}`).join(", ") || "No category details"}</p><p className="mt-1 text-xs text-muted-foreground">{dateText(request.createdAt)}{request.pickupPhone ? ` · pickup phone ${request.pickupPhone}` : ""}</p></div><div className="flex flex-wrap items-center gap-2"><Badge variant={request.status === "COMPLETED" ? "success" : request.status === "REJECTED" || request.status === "CANCELLED" ? "danger" : "accent"}>{request.status.replaceAll("_", " ")}</Badge><span className="text-sm font-semibold">{typeof request.finalFee === "number" ? money.format(request.finalFee) : typeof request.estimatedFee === "number" ? money.format(request.estimatedFee) : "Fee not recorded"}</span></div></article>)}</div> : <p className="p-6 text-sm text-muted-foreground">This customer has no pickup requests.</p>}</Card>
  </>
}

function Metric({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof ClipboardList }) {
  return <Card className="flex items-center gap-3 p-4"><span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><div><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 text-xl font-extrabold">{value}</p></div></Card>
}

async function Detail({ customerId }: { customerId: string }) {
  let data: AdminCustomerDetail | null
  try { data = await getAdminCustomer(customerId) } catch (error) { return <Card className="mt-3 p-5"><p role="alert" className="text-sm text-destructive">{apiErrorMessage(error)}</p></Card> }
  if (!data) notFound()
  return <CustomerDetails data={data} />
}

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin"><Link href="/admin/customers" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> All customers</Link><Detail customerId={customerId} /></DashboardShell>}</RoleGate>
}
