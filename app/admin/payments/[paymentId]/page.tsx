import { DemoBadge } from "@/components/ui/demo-badge"
import { apiErrorMessage } from "@/lib/customer-api"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Clock3, FileText } from "lucide-react"
import { notFound } from "next/navigation"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { ErrorState } from "@/components/ui/states"
import { getAdminPayment } from "@/lib/admin-payments"

export const metadata: Metadata = { title: "Payment details | EcoCycle" }
const money = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT" })
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })
function displayDate(value?: string) { if (!value) return "Not recorded"; const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? "Not recorded" : date.format(parsed) }
export default async function AdminPaymentDetailsPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/payments" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Payments</Link>
    <PaymentDetails paymentId={paymentId} />
  </DashboardShell>}</RoleGate>
}
async function PaymentDetails({ paymentId }: { paymentId: string }) {
  let payment
  try { payment = await getAdminPayment(paymentId) } catch (error) { return <div className="mt-5"><ErrorState title="Payment details could not be loaded" description={apiErrorMessage(error)} action={<Link href="/admin/payments" className={buttonVariants({ variant: "outline" })}>Back to payments</Link>} /></div> }
  if (!payment) notFound()
  const statusVariant = payment.status === "PAID" ? "success" : payment.status === "FAILED" ? "danger" : payment.status === "PENDING" ? "warning" : "neutral"
  const rows = [["Transaction ID", payment.transactionId], ["Payment record ID", payment.id], ["Payment amount", money.format(payment.amount)], ["Payment method", payment.paymentMethod], ["Provider", payment.paymentProvider || "Not recorded"], ["Transaction date", displayDate(payment.createdAt)], ["Verified date", displayDate(payment.verifiedAt)], ["Updated date", displayDate(payment.updatedAt)], ["Gateway reference", payment.providerReference || "Not recorded"], ["Checkout Session", payment.stripeCheckoutSessionId || "Not recorded"], ["PaymentIntent", payment.stripePaymentIntentId || "Not recorded"], ["Attempt number", payment.attemptNumber ? String(payment.attemptNumber) : "Not recorded"], ["Session expiry", displayDate(payment.expiresAt)], ["Webhook event count", String(payment.webhookEventIds?.length || 0)], ["Failure reason", payment.failureReason || "Not recorded"]]
  return <div className="mt-5 grid gap-4 xl:grid-cols-[1.3fr_0.7fr]"><Card className="p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Transaction details</p><h1 className="mt-1 break-all text-2xl font-extrabold">{payment.transactionId}<DemoBadge record={payment} /></h1></div><Badge variant={statusVariant}>{payment.status}</Badge></div><dl className="mt-6 grid gap-4 sm:grid-cols-2">{rows.map(([label, value]) => <div className="min-w-0 border-b pb-3" key={label}><dt className="text-xs font-semibold text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold">{value}</dd></div>)}</dl><p className="mt-5 rounded-xl bg-secondary/60 p-4 text-sm text-muted-foreground">Payment status is read-only. Verified revenue includes only records marked PAID with a server-recorded verification timestamp.</p></Card><div className="space-y-4"><Card className="p-5"><div className="flex items-center gap-2"><FileText aria-hidden="true" className="size-5 text-primary" /><h2 className="text-lg font-bold">Customer</h2></div><p className="mt-3 font-semibold">{payment.customer.name}</p><p className="text-sm text-muted-foreground">{payment.customer.email || "Email unavailable"}</p></Card><Card className="p-5"><div className="flex items-center gap-2"><Clock3 aria-hidden="true" className="size-5 text-primary" /><h2 className="text-lg font-bold">Related pickup request</h2></div>{payment.request ? <><Link className="mt-3 inline-block font-bold text-primary underline-offset-4 hover:underline" href={`/admin/requests/${encodeURIComponent(payment.request.requestNumber)}`}>{payment.request.requestNumber}</Link><dl className="mt-3 space-y-2 text-sm"><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Request status</dt><dd className="font-semibold">{payment.request.status || "Not recorded"}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Payment status</dt><dd className="font-semibold">{payment.request.paymentStatus || "Not recorded"}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Final fee</dt><dd className="font-semibold">{typeof payment.request.finalFee === "number" ? money.format(payment.request.finalFee) : "Not recorded"}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Service area</dt><dd className="text-right font-semibold">{payment.request.pickup?.serviceAreaName || "Not recorded"}</dd></div></dl></> : <p className="mt-3 text-sm text-muted-foreground">No matching pickup request is linked to this transaction.</p>}</Card><Card className="p-5"><div className="flex items-center gap-2"><CheckCircle2 aria-hidden="true" className="size-5 text-primary" /><h2 className="text-lg font-bold">Gateway information</h2></div><p className="mt-3 text-sm text-muted-foreground">Only the recorded provider reference is displayed when available. Gateway credentials and raw responses are not exposed.</p></Card></div></div>
}
