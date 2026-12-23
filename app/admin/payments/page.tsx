import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeft, CreditCard } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { PaymentManagementContent, PaymentManagementLoading } from "@/components/admin/payment-management"
import { adminPaymentQuery, readAdminPaymentFilters } from "@/lib/admin-payments"

export const metadata: Metadata = { title: "Payment management | EcoCycle" }
export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readAdminPaymentFilters(await searchParams)
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Admin dashboard</Link>
    <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14"><CreditCard aria-hidden="true" className="size-6" /></span><div><h1 className="text-2xl sm:text-3xl">Payment management</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Review recorded collection payments and verified revenue.</p></div></section>
    <Suspense key={adminPaymentQuery(filters)} fallback={<PaymentManagementLoading />}><PaymentManagementContent filters={filters} /></Suspense>
  </DashboardShell>}</RoleGate>
}
