import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeft, Recycle } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { RecyclingManagementContent, RecyclingManagementLoading } from "@/components/admin/recycling-management"
import { adminRecyclingQuery, readAdminRecyclingFilters } from "@/lib/admin-recycling"

export const metadata: Metadata = { title: "Recycling management | EcoCycle" }
export default async function AdminRecyclingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readAdminRecyclingFilters(await searchParams)
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Admin dashboard</Link>
    <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14"><Recycle aria-hidden="true" className="size-6" /></span><div><h1 className="text-2xl sm:text-3xl">Recycling management</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Review collected weights, recorded recycling splits and verified processing data.</p></div></section>
    <Suspense key={adminRecyclingQuery(filters)} fallback={<RecyclingManagementLoading />}><RecyclingManagementContent filters={filters} /></Suspense>
  </DashboardShell>}</RoleGate>
}
