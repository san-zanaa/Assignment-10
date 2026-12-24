import { DemoBadge } from "@/components/ui/demo-badge"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, MapPin, UserRound, Weight } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { AdminRequestActions } from "@/components/admin/request-actions"
import { AdminRequestStatusBadge } from "@/components/admin/request-management"
import { getAdminRequest, getEligibleOperators, type AdminRequest, type EligibleOperator } from "@/lib/admin-requests"
import { apiErrorMessage } from "@/lib/customer-api"
import { ErrorState } from "@/components/ui/states"

export const metadata: Metadata = { title: "Pickup request details | EcoCycle" }
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })
const money = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT" })
function displayDate(value?: string) { if (!value) return "Not recorded"; const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? value : date.format(parsed) }
function displayMoney(value?: number) { return typeof value === "number" && Number.isFinite(value) ? money.format(value) : "Not recorded" }

async function RequestDetail({ requestNumber, name }: { requestNumber: string; name: string }) {
    let request: AdminRequest | null
    try {
      request = await getAdminRequest(requestNumber)
    } catch (error) {
      return <DashboardShell name={name} role="admin"><ErrorState title="Pickup details could not be loaded" description={apiErrorMessage(error)} action={<Link href="/admin/requests" className={buttonVariants({ variant: "outline" })}>Back to requests</Link>} /></DashboardShell>
    }
    if (!request) notFound()
    let operators: EligibleOperator[] = []
    let operatorError: string | undefined
    if (request.status === "APPROVED" || request.status === "SCHEDULED") {
      try { operators = await getEligibleOperators() } catch (error) { operatorError = apiErrorMessage(error) }
    }
    return <DashboardShell name={name} role="admin">
      <Link href="/admin/requests" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> All requests</Link>
      <section className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Pickup request</p><h1 className="mt-1 break-all text-2xl sm:text-3xl">{request.requestNumber}<DemoBadge record={request} /></h1><div className="mt-3 flex flex-wrap gap-2"><AdminRequestStatusBadge status={request.status} />{request.paymentStatus && <span className="rounded-full border px-3 py-1 text-xs font-bold">Payment: {request.paymentStatus}</span>}</div><p className="mt-3 text-sm text-muted-foreground">Submitted {displayDate(request.createdAt)}</p></div>
        <AdminRequestActions request={request} operators={operators} operatorError={operatorError} />
      </section>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card className="p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><UserRound aria-hidden="true" className="size-5 text-primary" />Customer</h2><dl className="mt-4 grid gap-3 text-sm"><div><dt className="text-muted-foreground">Name</dt><dd className="font-semibold">{request.customer.name || request.pickup.contactName || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Email</dt><dd className="break-all">{request.customer.email || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Pickup phone</dt><dd>{request.pickup.phone || "Not recorded"}</dd></div></dl></Card>
        <Card className="p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><MapPin aria-hidden="true" className="size-5 text-primary" />Pickup</h2><dl className="mt-4 grid gap-3 text-sm"><div><dt className="text-muted-foreground">Address</dt><dd>{request.pickup.address || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Service area</dt><dd>{request.pickup.serviceAreaName || "Not recorded"}</dd></div><div><dt className="text-muted-foreground">Requested</dt><dd>{request.pickup.preferredDate || "Not set"}{request.pickup.preferredTime ? ` · ${request.pickup.preferredTime}` : ""}</dd></div><div><dt className="text-muted-foreground">Scheduled</dt><dd>{request.pickup.scheduledDate || "Not set"}{request.pickup.scheduledTime ? ` · ${request.pickup.scheduledTime}` : ""}</dd></div><div><dt className="text-muted-foreground">Instructions</dt><dd>{request.pickup.instructions || "None"}</dd></div></dl></Card>
        <Card className="p-5"><h2 className="text-lg font-bold">Assignment & fees</h2><dl className="mt-4 grid gap-3 text-sm"><div><dt className="text-muted-foreground">Operator</dt><dd className="font-semibold">{request.operator?.name || "Not assigned"}{request.operator?.email ? ` · ${request.operator.email}` : ""}</dd></div><div><dt className="text-muted-foreground">Estimated fee</dt><dd>{displayMoney(request.estimatedFee)}</dd></div><div><dt className="text-muted-foreground">Final fee</dt><dd>{displayMoney(request.finalFee)}</dd></div><div><dt className="text-muted-foreground">Rejection reason</dt><dd>{request.rejectionReason || "None"}</dd></div></dl></Card>
      </div>
      <Card className="mt-4 overflow-hidden"><div className="border-b p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><Weight aria-hidden="true" className="size-5 text-primary" />Requested categories</h2><p className="mt-1 text-sm text-muted-foreground">Actual weights and processing values appear when recorded by the collection workflow.</p></div><div className="divide-y">{request.categories.map((category, index) => <div key={`${category.categoryName}-${index}`} className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">Category</p><p className="font-semibold">{category.categoryName}</p></div><div><p className="text-xs text-muted-foreground">Estimated weight</p><p>{category.estimatedWeight ?? "Not recorded"} kg</p></div><div><p className="text-xs text-muted-foreground">Actual weight</p><p>{category.actualWeight ?? "Not recorded"} kg</p></div><div><p className="text-xs text-muted-foreground">Unit price snapshot</p><p>{displayMoney(category.unitPrice)} / kg</p></div><div><p className="text-xs text-muted-foreground">Recyclable weight</p><p>{typeof category.recyclableWeight === "number" ? `${category.recyclableWeight} kg` : "Not recorded"}</p></div><div><p className="text-xs text-muted-foreground">Non-recyclable weight</p><p>{typeof category.nonRecyclableWeight === "number" ? `${category.nonRecyclableWeight} kg` : "Not recorded"}</p></div><div><p className="text-xs text-muted-foreground">Processing status</p><p>{category.processingStatus === "PROCESSED" ? "Processed" : "Pending"}</p></div>{category.notes && <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">Customer notes: {category.notes}</p>}</div>)}</div></Card>
      <Card className="mt-4 p-5"><h2 className="text-lg font-bold">Request timeline</h2>{request.timeline?.length ? <ol className="mt-4 grid gap-3">{request.timeline.map((item, index) => <li key={`${item.status}-${item.at}-${index}`} className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-primary pl-3 text-sm"><AdminRequestStatusBadge status={item.status} /><time className="text-muted-foreground">{displayDate(item.at)}</time></li>)}</ol> : <p className="mt-3 text-sm text-muted-foreground">No status history has been recorded.</p>}</Card>
    </DashboardShell>
}

export default async function AdminRequestDetailPage({ params }: { params: Promise<{ requestNumber: string }> }) {
  const { requestNumber } = await params
  return <RoleGate role="admin">{(user) => <RequestDetail requestNumber={requestNumber} name={user.name} />}</RoleGate>
}
