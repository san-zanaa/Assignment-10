import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeft, MapPinned } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { ServiceAreaLoading, ServiceAreaManagementContent } from "@/components/admin/service-area-management"
import { readServiceAreaFilters, serviceAreaQuery } from "@/lib/admin-service-areas"

export const metadata: Metadata = { title: "Service areas | EcoCycle" }
export default async function AdminServiceAreasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readServiceAreaFilters(await searchParams)
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Admin dashboard</Link>
    <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14"><MapPinned aria-hidden="true" className="size-6" /></span><div><h1 className="text-2xl sm:text-3xl">Service area management</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Manage the active locations customers can select for a pickup.</p></div></section>
    <Suspense key={serviceAreaQuery(filters)} fallback={<ServiceAreaLoading />}><ServiceAreaManagementContent filters={filters} /></Suspense>
  </DashboardShell>}</RoleGate>
}
