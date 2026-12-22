import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeft, Truck } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { PickupForm } from "@/components/dashboard/pickup-form"
import { getPickupOptions } from "@/lib/pickup"

export const metadata: Metadata = { title: "Request waste pickup | EcoCycle" }

async function PickupContent({ name }: { name: string }) {
  const options = await getPickupOptions().catch(() => null)
  if (!options)
    return (
      <Card>
        <ErrorState
          title="Pickup options unavailable"
          description="We couldn't load the collection categories and service areas. Please try again."
          action={
            <a href="/dashboard/request-pickup" className={buttonVariants()}>
              Retry
            </a>
          }
        />
      </Card>
    )
  if (!options.categories.length || !options.serviceAreas.length)
    return (
      <Card>
        <EmptyState
          title="Pickup booking is currently unavailable"
          description={
            !options.categories.length && !options.serviceAreas.length
              ? "No active priced waste categories or service areas have been published yet."
              : !options.categories.length
                ? "No active waste categories with configured prices are available yet."
                : "No active service areas have been published yet."
          }
          action={
            <>
              <a
                href="/dashboard/request-pickup"
                className={buttonVariants({ variant: "outline" })}
              >
                Check availability
              </a>
              <Link href="/dashboard" className={buttonVariants()}>
                Back to overview
              </Link>
            </>
          }
        />
      </Card>
    )
  return <PickupForm options={options} customerName={name} />
}

function PickupLoading() {
  return (
    <div
      role="status"
      aria-label="Loading pickup options"
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]"
    >
      <Card className="grid gap-5 p-6">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
      </Card>
      <Card className="grid gap-4 p-6">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-24 w-full" />
      </Card>
    </div>
  )
}

export default function RequestPickupPage() {
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft aria-hidden="true" /> Back to overview
          </Link>
          <section className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
              <Truck className="size-7" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl text-balance sm:text-3xl">
                Request waste pickup
              </h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Choose your materials, tell us where to collect them and review
                your estimated fee.
              </p>
            </div>
          </section>
          <Suspense fallback={<PickupLoading />}>
            <PickupContent name={user.name} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
