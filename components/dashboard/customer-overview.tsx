import { DemoBadge } from "@/components/ui/demo-badge"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowDown,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Leaf,
  Recycle,
  Truck,
  Wallet,
} from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  getCustomerOverview,
  type CustomerOverview,
  type CustomerRequest,
  type RequestStatus,
} from "@/lib/customer-dashboard"
import { cn } from "@/lib/utils"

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
const weight = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })
const statusLabels: Record<RequestStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  SCHEDULED: "Scheduled",
  COLLECTED: "Collected",
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
}

function RequestBadge({ status }: { status: RequestStatus }) {
  const variant =
    status === "COMPLETED" || status === "PAID" || status === "COLLECTED"
      ? "success"
      : status === "REJECTED" || status === "CANCELLED"
        ? "danger"
        : status === "REQUESTED" || status === "AWAITING_PAYMENT"
          ? "warning"
          : "neutral"
  return (
    <Badge variant={variant}>{statusLabels[status] || "Unknown status"}</Badge>
  )
}

function RequestDetails({ request }: { request: CustomerRequest }) {
  return (
    <Dialog>
      <DialogTrigger
        className={buttonVariants({ variant: "ghost", size: "sm" })}
        aria-label={`View request ${request.requestNumber}`}
      >
        Details <ArrowRight aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogTitle className="break-words">
          Request {request.requestNumber}<DemoBadge record={request} />
        </DialogTitle>
        <DialogDescription>
          Submitted {date.format(new Date(request.createdAt))}
        </DialogDescription>
        <div className="mt-5">
          <RequestBadge status={request.status} />
        </div>
        <h3 className="mt-6 text-base">Waste categories</h3>
        <ul className="mt-3 grid gap-3">
          {request.categories.map((category, index) => (
            <li key={index} className="rounded-lg border p-3">
              <p className="font-semibold">{category.name}</p>
              {typeof category.estimatedWeight === "number" && (
                <p className="text-sm text-muted-foreground">
                  Estimated {weight.format(category.estimatedWeight)} kg
                </p>
              )}
              {typeof category.actualWeight === "number" && (
                <p className="text-sm text-muted-foreground">
                  Collected {weight.format(category.actualWeight)} kg
                </p>
              )}
            </li>
          ))}
        </ul>
        <dl className="mt-5 grid gap-2 text-sm">
          {typeof request.estimatedFee === "number" && (
            <div className="flex justify-between gap-2">
              <dt>Estimated fee</dt>
              <dd className="font-bold">
                {money.format(request.estimatedFee)}
              </dd>
            </div>
          )}
          {typeof request.finalFee === "number" && (
            <div className="flex justify-between gap-2">
              <dt>Final fee</dt>
              <dd className="font-bold">{money.format(request.finalFee)}</dd>
            </div>
          )}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

export function DashboardWelcomePanel({ name }: { name: string }) {
  return (
    <section
      id="overview"
      className="relative isolate overflow-hidden rounded-2xl bg-forest text-warm-white lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
    >
      <div className="relative z-10 max-w-xl p-5 sm:p-8 xl:p-10">
        <p className="mb-3 flex items-center gap-2 text-sm font-bold text-lime">
          <Leaf aria-hidden="true" className="size-4" /> Your EcoCycle account
        </p>
        <h1 className="text-2xl leading-tight break-words sm:text-3xl xl:text-4xl">
          Welcome back, {name}!
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-mint sm:text-base">
          Manage your collections, keep track of payments and see how your waste
          is recovered.
        </p>
        <a
          href="/dashboard/request-pickup"
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-6 h-auto min-h-12 bg-lime px-4 py-3 whitespace-normal text-ink hover:bg-mint focus-visible:outline-lime"
          )}
        >
          Request a Waste Pickup <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <div className="relative h-36 overflow-hidden bg-mint sm:h-44 lg:h-auto">
        <Image
          src="/illustrations/collection-neighbourhood.svg"
          alt=""
          fill
          sizes="(min-width: 1024px) 35vw, 100vw"
          unoptimized
          className="object-cover object-center"
        />
      </div>
    </section>
  )
}

function Metrics({ data }: { data: CustomerOverview }) {
  const cards = [
    {
      label: "Total Pickup Requests",
      value: data.totalRequests,
      caption: "All your requests",
      icon: ClipboardList,
      color: "bg-secondary text-primary",
    },
    {
      label: "Pending Requests",
      value: data.pendingRequests,
      caption: "Requests in progress",
      icon: CalendarClock,
      color: "bg-warning-surface text-warning",
    },
    {
      label: "Completed Collections",
      value: data.completedCollections,
      caption: "Pickups already collected",
      icon: CheckCircle2,
      color: "bg-success-surface text-success",
    },
    {
      label: "Total Amount Paid",
      value: money.format(data.totalPaid),
      caption: "Verified payments",
      icon: Wallet,
      color: "bg-accent/40 text-ink dark:text-warm-white",
    },
  ]
  return (
    <section
      aria-label="Collection overview statistics"
      className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4 xl:gap-4"
    >
      {cards.map(({ label, value, caption, icon: Icon, color }) => (
        <Card key={label} className="min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-xl",
                color
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="text-sm font-semibold text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight break-words sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{caption}</p>
        </Card>
      ))}
    </section>
  )
}

export function QuickActions() {
  const actions = [
    {
      href: "/dashboard/request-pickup",
      title: "Request a Waste Pickup",
      description: "Prepare for your next collection",
      icon: Truck,
    },
    {
      href: "#requests",
      title: "Track My Requests",
      description: "Check your collection progress",
      icon: ClipboardList,
    },
    {
      href: "#payments",
      title: "View Payment History",
      description: "Review collection payments",
      icon: Wallet,
    },
  ]
  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-3">
      <h2 id="quick-actions-heading" className="text-xl">
        Quick actions
      </h2>
      <div className="grid gap-3 md:grid-cols-3">
        {actions.map(({ href, title, description, icon: Icon }) => (
          <a
            key={href}
            href={href}
            className="group flex min-w-0 items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary motion-safe:transition-transform motion-safe:hover:-translate-y-1"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug font-extrabold">{title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {description}
              </p>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
            />
          </a>
        ))}
      </div>
    </section>
  )
}

function Pagination({
  total,
  page,
  otherPage,
  section,
}: {
  total: number
  page: number
  otherPage: number
  section: "requests" | "payments"
}) {
  const pages = Math.max(1, Math.ceil(total / 5))
  if (pages === 1 && page === 1) return null
  const href = (next: number) =>
    `/dashboard?requestsPage=${section === "requests" ? next : otherPage}&paymentsPage=${section === "payments" ? next : otherPage}#${section}`
  return (
    <nav
      aria-label={`${section} pagination`}
      className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm"
    >
      <span className="text-muted-foreground">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link
            href={href(Math.min(page - 1, pages))}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Previous
          </Link>
        )}
        {page < pages && (
          <Link
            href={href(page + 1)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Next
          </Link>
        )}
      </div>
    </nav>
  )
}

function RecentRequests({ data }: { data: CustomerOverview }) {
  return (
    <section
      id="requests"
      className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
      aria-labelledby="requests-heading"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="requests-heading" className="text-xl">
            Recent activity
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your pickup request history, newest first.
          </p>
        </div>
        <Badge>
          {data.totalRequests}{" "}
          {data.totalRequests === 1 ? "request" : "requests"}
        </Badge>
      </div>
      {data.requests.length ? (
        <Table aria-label="Customer pickup requests">
          <TableHeader>
            <TableRow>
              <TableHead>Request ID</TableHead>
              <TableHead>Waste category</TableHead>
              <TableHead>Request date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.requests.map((request) => (
              <TableRow key={request.id} className="hover:bg-muted/40">
                <TableCell className="font-bold whitespace-nowrap">
                  {request.requestNumber}<DemoBadge record={request} />
                </TableCell>
                <TableCell className="min-w-32">
                  {request.categories
                    .map((category) => category.name)
                    .join(", ") || "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {date.format(new Date(request.createdAt))}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <RequestBadge status={request.status} />
                </TableCell>
                <TableCell>
                  <RequestDetails request={request} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          title={
            data.totalRequests
              ? "No requests on this page"
              : "No pickup requests yet"
          }
          description={
            data.totalRequests
              ? "Return to the first page to review your requests."
              : "Your pickup requests and collection updates will appear here."
          }
          action={
            <a
              href="/dashboard/request-pickup"
              className={buttonVariants({ variant: "outline" })}
            >
              Explore pickup options <ArrowDown aria-hidden="true" />
            </a>
          }
          className="py-8"
        />
      )}
      <Pagination
        total={data.totalRequests}
        page={data.requestPage}
        otherPage={data.paymentPage}
        section="requests"
      />
    </section>
  )
}

function PaymentHistory({ data }: { data: CustomerOverview }) {
  return (
    <section
      id="payments"
      className="min-w-0 rounded-xl border bg-card p-4 shadow-sm sm:p-6"
      aria-labelledby="payments-heading"
    >
      <h2 id="payments-heading" className="text-xl">
        Payment history
      </h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        Your recorded collection payments.
      </p>
      {data.payments.length ? (
        <Table aria-label="Customer payment history">
          <TableHeader>
            <TableRow>
              <TableHead>Request</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.payments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell>
                  {payment.requestNumber || payment.id}
                  <DemoBadge record={payment} />
                </TableCell>
                <TableCell className="font-bold whitespace-nowrap">
                  {money.format(payment.amount)}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {date.format(new Date(payment.createdAt))}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <Badge
                    variant={
                      payment.status === "PAID" && payment.verifiedAt
                        ? "success"
                        : payment.status === "FAILED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {payment.status === "PAID"
                      ? payment.verifiedAt
                        ? "Verified paid"
                        : "Pending verification"
                      : payment.status === "FAILED"
                        ? "Failed"
                        : payment.status === "UNPAID"
                          ? "Unpaid"
                          : "Pending"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState
          title={
            data.totalPayments
              ? "No payments on this page"
              : "No payment records yet"
          }
          description="Your collection payment history will appear here when payments are recorded."
          className="py-6"
        />
      )}
      <Pagination
        total={data.totalPayments}
        page={data.paymentPage}
        otherPage={data.requestPage}
        section="payments"
      />
    </section>
  )
}

function RecyclingImpact({ data }: { data: CustomerOverview }) {
  const { recyclableWeight, nonRecyclableWeight, processedCategories } =
    data.impact
  return (
    <section
      id="impact"
      className="min-w-0 rounded-xl border bg-card p-4 shadow-sm sm:p-6"
      aria-labelledby="impact-heading"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
          <Recycle aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 id="impact-heading" className="text-xl">
            Recycling impact
          </h2>
          <p className="text-sm text-muted-foreground">
            Processed materials from paid collections
          </p>
        </div>
      </div>
      {processedCategories ? (
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-secondary p-4">
            <dt className="text-sm font-semibold">Recyclable weight</dt>
            <dd className="mt-2 text-2xl font-extrabold">
              {weight.format(recyclableWeight)} kg
            </dd>
          </div>
          <div className="rounded-lg bg-muted p-4">
            <dt className="text-sm font-semibold">Non-recyclable weight</dt>
            <dd className="mt-2 text-2xl font-extrabold">
              {weight.format(nonRecyclableWeight)} kg
            </dd>
          </div>
          <div className="text-sm text-muted-foreground sm:col-span-2">
            {processedCategories} processed category{" "}
            {processedCategories === 1 ? "line" : "lines"}
          </div>
        </dl>
      ) : (
        <div className="mt-5 grid gap-4 rounded-xl bg-secondary/60 p-4 sm:grid-cols-[1fr_8rem] sm:items-center">
          <p className="text-sm text-secondary-foreground">
            Recycling results will appear after collection, verified payment and
            material processing.
          </p>
          <Image
            src="/illustrations/step-recover.svg"
            alt=""
            width={240}
            height={155}
            unoptimized
            className="h-auto w-full max-w-32"
          />
        </div>
      )}
    </section>
  )
}

export function PickupAndProfile({
  name,
  email,
}: {
  name: string
  email: string
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section id="pickup" className="rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl">Request waste pickup</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Check available waste categories and service areas before submitting a
          pickup request.
        </p>
        <Link
          href="/dashboard/request-pickup"
          className={cn(buttonVariants({ variant: "outline" }), "mt-4")}
        >
          Request a Waste Pickup <ArrowRight aria-hidden="true" />
        </Link>
      </section>
      <section
        id="profile"
        className="min-w-0 rounded-xl border bg-card p-5 sm:p-6"
      >
        <h2 className="text-xl">Your profile</h2>
        <dl className="mt-4 grid gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Full name</dt>
            <dd className="mt-1 font-semibold break-words">{name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email address</dt>
            <dd className="mt-1 font-semibold break-all">{email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Account type</dt>
            <dd className="mt-1 font-semibold">Customer</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}

export function DashboardDataLoading() {
  return (
    <div
      role="status"
      aria-label="Loading your dashboard data"
      className="space-y-5"
    >
      <div className="grid gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Card key={index} className="space-y-4 p-5">
            <Skeleton className="size-11" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-8 w-1/2" />
          </Card>
        ))}
      </div>
      <Card className="space-y-4 p-5">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
      </Card>
    </div>
  )
}

export async function CustomerOverviewData({
  requestsPage,
  paymentsPage,
}: {
  requestsPage: number
  paymentsPage: number
}) {
  const data = await getCustomerOverview(requestsPage, paymentsPage).catch(
    () => null
  )
  if (!data)
    return (
      <>
        <QuickActions />
        <Card id="requests">
          <ErrorState
            title="We couldn't load your dashboard"
            description="Your collection and payment records are temporarily unavailable. Please try again."
            action={
              <a
                href={`/dashboard?requestsPage=${requestsPage}&paymentsPage=${paymentsPage}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Retry dashboard
              </a>
            }
          />
        </Card>
        <div className="grid gap-4 xl:grid-cols-2">
          <Card id="payments" className="p-5">
            <h2 className="text-xl">Payment history</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Payment records are temporarily unavailable.
            </p>
          </Card>
          <Card id="impact" className="p-5">
            <h2 className="text-xl">Recycling impact</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Recycling results are temporarily unavailable.
            </p>
          </Card>
        </div>
      </>
    )
  return (
    <>
      <Metrics data={data} />
      <QuickActions />
      <RecentRequests data={data} />
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <PaymentHistory data={data} />
        <RecyclingImpact data={data} />
      </div>
    </>
  )
}
