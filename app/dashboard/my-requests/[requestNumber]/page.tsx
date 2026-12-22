import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeft } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import {
  RequestDetailContent,
  RequestsLoading,
} from "@/components/dashboard/request-management"

export const metadata: Metadata = { title: "Pickup request details | EcoCycle" }

export default async function RequestDetailsPage({
  params,
}: {
  params: Promise<{ requestNumber: string }>
}) {
  const { requestNumber } = await params
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <Link
            href="/dashboard/my-requests"
            className={buttonVariants({ variant: "ghost" })}
          >
            <ArrowLeft aria-hidden="true" /> Back to my requests
          </Link>
          <Suspense fallback={<RequestsLoading />}>
            <RequestDetailContent requestNumber={requestNumber} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
