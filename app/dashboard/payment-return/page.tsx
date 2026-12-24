import type { Metadata } from "next"
import Link from "next/link"
import { CreditCard } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PaymentReturnStatus } from "@/components/dashboard/payment-return-status"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = { title: "Payment status | EcoCycle" }
export default async function PaymentReturnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const paymentId = typeof query.payment_id === "string" && /^[a-f\d]{24}$/i.test(query.payment_id) ? query.payment_id : ""
  const cancelled = query.cancelled === "1"
  return <RoleGate role="customer">{(user) => <DashboardShell name={user.name}>
    <section className="rounded-2xl border bg-card p-5 sm:p-7">
      <div className="flex items-center gap-3"><CreditCard aria-hidden="true" className="size-7 text-primary" /><h1 className="text-2xl font-extrabold">Payment status</h1></div>
      {paymentId ? <PaymentReturnStatus key={paymentId} paymentId={paymentId} cancelled={cancelled} /> : <div className="mt-5"><p>Payment reference is missing or invalid.</p><Link className={buttonVariants({ variant: "outline" })} href="/dashboard/payment-history">Open payment history</Link></div>}
    </section>
  </DashboardShell>}</RoleGate>
}
