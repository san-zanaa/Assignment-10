import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import {
  ArrowDownLeft,
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Clock3,
  CreditCard,
  Search,
  WalletCards,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { Select } from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  getPaymentHistory,
  paymentStatuses,
  type CustomerPaymentRecord,
  type PaymentFilters,
  type PaymentStatus,
} from "@/lib/customer-payments"
import { StripeCheckoutButton } from "@/components/dashboard/stripe-checkout-button"

const money = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})
const date = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const statusStyle: Record<PaymentStatus, string> = {
  UNPAID: "border-amber-300 bg-amber-50 text-amber-900",
  PENDING: "border-sky-300 bg-sky-50 text-sky-900",
  PAID: "border-green-300 bg-green-50 text-green-900",
  FAILED: "border-red-300 bg-red-50 text-red-900",
}
const statusLabel: Record<PaymentStatus, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
}

function safeDate(value?: string) {
  if (!value) return "Not recorded"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "Not recorded" : date.format(parsed)
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge className={statusStyle[status]}>
      <span
        aria-hidden="true"
        className="mr-1.5 size-1.5 rounded-full bg-current"
      />
      {statusLabel[status]}
    </Badge>
  )
}

function SummaryCard({
  title,
  value,
  helper,
  icon: Icon,
}: {
  title: string
  value: string
  helper: string
  icon: typeof WalletCards
}) {
  return (
    <Card className="flex min-w-0 items-start gap-4 p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted-foreground">{title}</p>
        <p className="mt-1 truncate text-2xl font-extrabold text-foreground">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
      </div>
    </Card>
  )
}

function PaymentDetails({ payment }: { payment: CustomerPaymentRecord }) {
  return (
    <details className="group rounded-lg border bg-background">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-bold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        View details
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-90"
        />
      </summary>
      <dl className="grid gap-x-6 gap-y-4 border-t px-3 py-4 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-muted-foreground">Transaction ID</dt>
          <dd className="mt-1 font-semibold break-all">
            {payment.transactionId}
            <DemoBadge record={payment} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Related pickup request</dt>
          <dd className="mt-1">
            <Link
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href={`/dashboard/my-requests/${encodeURIComponent(payment.requestNumber)}`}
            >
              {payment.requestNumber}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="mt-1 font-semibold">{money.format(payment.amount)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Payment method</dt>
          <dd className="mt-1 font-semibold">
            {payment.paymentMethod || "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="mt-1">
            <PaymentStatusBadge status={payment.status} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Transaction date</dt>
          <dd className="mt-1 font-semibold">{safeDate(payment.createdAt)}</dd>
        </div>
        {payment.providerReference && (
          <div className="min-w-0">
            <dt className="text-muted-foreground">Provider reference</dt>
            <dd className="mt-1 font-semibold break-all">
              {payment.providerReference}
            </dd>
          </div>
        )}
        {payment.failureReason && payment.status === "FAILED" && (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Failure reason</dt>
            <dd className="mt-1 font-semibold">{payment.failureReason}</dd>
          </div>
        )}
        {payment.canRetry && <div className="sm:col-span-2"><dt className="text-muted-foreground">Payment retry</dt><dd className="mt-2"><StripeCheckoutButton requestNumber={payment.requestNumber} compact /></dd></div>}
      </dl>
    </details>
  )
}

function PaymentRow({ payment }: { payment: CustomerPaymentRecord }) {
  return (
    <TableRow>
      <TableCell className="min-w-40">
        <p
          className="max-w-48 truncate font-bold"
          title={payment.transactionId}
        >
          {payment.transactionId}
            <DemoBadge record={payment} />
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {safeDate(payment.createdAt)}
        </p>
      </TableCell>
      <TableCell>
        <Link
          className="font-semibold text-primary underline-offset-4 hover:underline"
          href={`/dashboard/my-requests/${encodeURIComponent(payment.requestNumber)}`}
        >
          {payment.requestNumber}
        </Link>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {payment.paymentMethod || "Not recorded"}
      </TableCell>
      <TableCell className="font-bold whitespace-nowrap">
        {money.format(payment.amount)}
      </TableCell>
      <TableCell>
        <PaymentStatusBadge status={payment.status} />
      </TableCell>
      <TableCell>
        <PaymentDetails payment={payment} />
      </TableCell>
    </TableRow>
  )
}

function PaymentCard({ payment }: { payment: CustomerPaymentRecord }) {
  return (
    <article className="space-y-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">
            Transaction
          </p>
          <p className="mt-1 text-sm font-bold break-all">
            {payment.transactionId}
            <DemoBadge record={payment} />
          </p>
        </div>
        <PaymentStatusBadge status={payment.status} />
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Pickup request</dt>
          <dd className="mt-1 truncate font-semibold">
            <Link
              className="text-primary underline-offset-4 hover:underline"
              href={`/dashboard/my-requests/${encodeURIComponent(payment.requestNumber)}`}
            >
              {payment.requestNumber}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Payment date</dt>
          <dd className="mt-1 font-semibold">{safeDate(payment.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Payment method</dt>
          <dd className="mt-1 font-semibold">
            {payment.paymentMethod || "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Amount</dt>
          <dd className="mt-1 font-extrabold">
            {money.format(payment.amount)}
          </dd>
        </div>
      </dl>
      <PaymentDetails payment={payment} />
    </article>
  )
}

function Pagination({
  page,
  totalPages,
  filters,
}: {
  page: number
  totalPages: number
  filters: PaymentFilters
}) {
  const href = (nextPage: number) => {
    const query = new URLSearchParams()
    if (filters.search) query.set("search", filters.search)
    if (filters.status !== "ALL") query.set("status", filters.status)
    if (filters.from) query.set("from", filters.from)
    if (filters.to) query.set("to", filters.to)
    query.set("page", String(nextPage))
    return `/dashboard/payment-history?${query}`
  }
  return (
    <nav
      aria-label="Payment history pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-sm"
    >
      <p className="text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Link
          aria-disabled={page <= 1}
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={href(Math.max(1, page - 1))}
          tabIndex={page <= 1 ? -1 : undefined}
        >
          Previous
        </Link>
        <Link
          aria-disabled={page >= totalPages}
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={href(Math.min(totalPages, page + 1))}
          tabIndex={page >= totalPages ? -1 : undefined}
        >
          Next
        </Link>
      </div>
    </nav>
  )
}

export function PaymentHistoryLoading() {
  return (
    <div
      role="status"
      aria-label="Loading payment history"
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {paymentStatuses.map((status) => (
          <Skeleton key={status} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  )
}

export async function PaymentHistoryContent({
  filters,
}: {
  filters: PaymentFilters
}) {
  if (filters.from && filters.to && filters.from > filters.to) {
    return (
      <Card>
        <ErrorState
          title="Check your date range"
          description="Choose a start date on or before the end date, then apply the filters again."
        />
      </Card>
    )
  }

  let history
  try {
    history = await getPaymentHistory(filters)
  } catch {
    return (
      <Card>
        <ErrorState
          title="Payment history could not be loaded"
          description="Your payment records are unavailable right now. Please try again."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/dashboard/payment-history"
            >
              Try again
            </Link>
          }
        />
      </Card>
    )
  }

  const summary = history.summary
  const hasFilters = Boolean(
    filters.search || filters.from || filters.to || filters.status !== "ALL"
  )
  return (
    <div className="space-y-6">
      <section
        aria-label="Payment summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          title="Total payments"
          value={summary.totalPayments.toLocaleString("en-BD")}
          helper="Recorded payment attempts"
          icon={WalletCards}
        />
        <SummaryCard
          title="Total amount paid"
          value={money.format(summary.totalAmountPaid)}
          helper="Verified paid records"
          icon={ArrowDownLeft}
        />
        <SummaryCard
          title="Pending payments"
          value={summary.pendingPayments.toLocaleString("en-BD")}
          helper="Unpaid or awaiting confirmation"
          icon={Clock3}
        />
        <SummaryCard
          title="Failed payments"
          value={summary.failedPayments.toLocaleString("en-BD")}
          helper="Records marked failed"
          icon={CircleAlert}
        />
      </section>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold">Payment history</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Payments attached to your pickup requests.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground">
              <CreditCard aria-hidden="true" className="size-4" /> BDT currency
            </span>
          </div>
          <form
            action="/dashboard/payment-history"
            className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1.6fr)_minmax(9rem,0.8fr)_minmax(9rem,0.8fr)_minmax(9rem,0.8fr)_auto]"
          >
            <label className="relative min-w-0">
              <span className="sr-only">Search transaction or request ID</span>
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                className="h-11 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                name="search"
                placeholder="Transaction or request ID"
                defaultValue={filters.search}
              />
            </label>
            <label>
              <span className="sr-only">Filter by payment status</span>
              <Select name="status" defaultValue={filters.status}>
                <option value="ALL">All statuses</option>
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel[status]}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              <span className="sr-only">Payments from date</span>
              <input
                aria-label="Payments from date"
                className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                type="date"
                name="from"
                defaultValue={filters.from}
              />
            </label>
            <label>
              <span className="sr-only">Payments to date</span>
              <input
                aria-label="Payments to date"
                className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                type="date"
                name="to"
                defaultValue={filters.to}
              />
            </label>
            <button className={buttonVariants({ size: "lg" })} type="submit">
              Apply filters
            </button>
          </form>
          {filters.from && filters.to && filters.from > filters.to && (
            <p
              role="alert"
              className="mt-3 text-sm font-semibold text-destructive"
            >
              Choose a start date on or before the end date.
            </p>
          )}
        </div>

        {history.records.length ? (
          <>
            <div className="hidden md:block">
              <Table aria-label="Your payment history">
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction / date</TableHead>
                    <TableHead>Pickup request</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.records.map((payment) => (
                    <PaymentRow key={payment.id} payment={payment} />
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="grid gap-3 p-4 md:hidden">
              {history.records.map((payment) => (
                <PaymentCard key={payment.id} payment={payment} />
              ))}
            </div>
            {history.totalPages > 1 && (
              <Pagination
                page={history.page}
                totalPages={history.totalPages}
                filters={filters}
              />
            )}
          </>
        ) : (
          <EmptyState
            title={hasFilters ? "No matching payments" : "No payments yet"}
            description={
              hasFilters
                ? "Try changing the search, status or date filters."
                : "Payment records for your pickup requests will appear here when available."
            }
            action={
              hasFilters ? (
                <Link
                  className={buttonVariants({ variant: "outline" })}
                  href="/dashboard/payment-history"
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  className={buttonVariants({ variant: "outline" })}
                  href="/dashboard/my-requests"
                >
                  View my pickup requests
                </Link>
              )
            }
          />
        )}
      </section>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Payment dates use Bangladesh local time. Payment status is read from the
        server and cannot be changed from this page.
      </p>
    </div>
  )
}
