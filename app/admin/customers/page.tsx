import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ArrowLeft, Users } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { AdminCustomersContent, AdminCustomersLoading } from "@/components/admin/customer-management"
import { adminCustomerQuery, readAdminCustomerFilters } from "@/lib/admin-customers"

export const metadata: Metadata = { title: "Customer management | EcoCycle" }

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readAdminCustomerFilters(await searchParams)
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Admin dashboard</Link>
    <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14"><Users aria-hidden="true" className="size-6" /></span><div><h1 className="text-2xl sm:text-3xl">Customer management</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Review customer accounts, profile details and pickup activity.</p></div></section>
    <Suspense key={adminCustomerQuery(filters)} fallback={<AdminCustomersLoading />}><AdminCustomersContent filters={filters} /></Suspense>
  </DashboardShell>}</RoleGate>
}
