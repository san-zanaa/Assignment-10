import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ClipboardList } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { AdminRequestsContent, AdminRequestsLoading } from "@/components/admin/request-management"
import { readAdminRequestFilters, adminRequestQuery } from "@/lib/admin-requests"
import { Suspense } from "react"

export const metadata: Metadata = { title: "Pickup requests | EcoCycle" }

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readAdminRequestFilters(await searchParams)
  return (
    <RoleGate role="admin">
      {(user) => (
        <DashboardShell name={user.name} role="admin">
          <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <ArrowLeft aria-hidden="true" /> Admin dashboard
          </Link>
          <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14"><ClipboardList aria-hidden="true" className="size-6" /></span>
            <div><h1 className="text-2xl sm:text-3xl">Pickup request management</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Review requests, assign operators and manage pickup schedules.</p></div>
          </section>
          <Suspense key={adminRequestQuery(filters)} fallback={<AdminRequestsLoading />}>
            <AdminRequestsContent filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
