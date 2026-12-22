import type { Metadata } from "next"
import { Suspense } from "react"
import { WalletCards } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import {
  PaymentHistoryContent,
  PaymentHistoryLoading,
} from "@/components/dashboard/payment-history"
import { readPaymentFilters } from "@/lib/customer-payments"

export const metadata: Metadata = { title: "Payment history | EcoCycle" }

export default async function PaymentHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filters = readPaymentFilters(await searchParams)
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <section className="flex items-start gap-4 rounded-2xl border bg-card p-5 sm:p-7">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14">
              <WalletCards aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Payment history
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Review payment records linked to your waste pickup requests.
              </p>
            </div>
          </section>
          <Suspense
            key={`${filters.search}-${filters.status}-${filters.from}-${filters.to}-${filters.page}`}
            fallback={<PaymentHistoryLoading />}
          >
            <PaymentHistoryContent filters={filters} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
