import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import type { ReactNode } from "react"
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  Phone,
  UserRound,
} from "lucide-react"
import { CollectPickupButton } from "@/components/operator/collect-pickup-button"
import { OperatorWeightRecording } from "@/components/operator/operator-weight-recording"
import { OperatorRecyclingBreakdown } from "@/components/operator/operator-recycling-breakdown"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  AccessDeniedState,
  EmptyState,
  ErrorState,
  Skeleton,
  UnauthorizedState,
} from "@/components/ui/states"
import { getOperatorRequest } from "@/lib/operator-requests"
import { isCollectionHistoryStatus } from "@/lib/operator-history"

const dateFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
const dateTimeFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
})

function dateText(value?: string | null) {
  if (!value) return "Not recorded"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? "Not recorded"
    : dateFormat.format(parsed)
}

function dateTimeText(value?: string | null) {
  if (!value) return "Not recorded"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? "Not recorded"
    : dateTimeFormat.format(parsed)
}

function telephoneHref(value?: string | null) {
  const phone = value?.trim() ?? ""
  const digits = phone.replace(/\D/g, "")
  if (
    !/^\+?[0-9][0-9 ()-]{6,19}$/.test(phone) ||
    digits.length < 7 ||
    digits.length > 15
  )
    return null
  return `tel:${phone.startsWith("+") ? "+" : ""}${digits}`
}

function DetailNavigation({ history = false }: { history?: boolean }) {
  if (history)
    return (
      <nav aria-label="Collection history navigation">
        <Link
          href="/operator/history"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft aria-hidden="true" /> Collection history
        </Link>
      </nav>
    )
  return (
    <nav
      aria-label="Pickup details navigation"
      className="flex flex-wrap items-center gap-2"
    >
      <Link
        href="/operator/requests"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft aria-hidden="true" /> Assigned pickup requests
      </Link>
      <Link
        href="/operator/schedule"
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <CalendarClock aria-hidden="true" /> Pickup schedule
      </Link>
    </nav>
  )
}

export function OperatorRequestDetailLoading({
  history = false,
}: { history?: boolean } = {}) {
  return (
    <div className="space-y-5">
      <DetailNavigation history={history} />
      <div
        role="status"
        aria-label="Loading pickup details"
        className="space-y-5"
      >
        <Skeleton className="h-36" />
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    </div>
  )
}

function Definition({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-semibold break-words">{children}</dd>
    </div>
  )
}

export async function OperatorRequestDetail({
  requestNumber,
  history = false,
}: {
  requestNumber: string
  history?: boolean
}) {
  let result
  try {
    result = await getOperatorRequest(requestNumber)
  } catch {
    return (
      <div className="space-y-5">
        <DetailNavigation history={history} />
        <Card>
          <ErrorState
            title="Request details unavailable"
            description="We couldn’t load this assigned request. Try again in a moment."
            action={
              <Link
                className={buttonVariants({ variant: "outline" })}
                href={`/operator/requests/${encodeURIComponent(requestNumber)}${history ? "?view=history" : ""}`}
              >
                Try again
              </Link>
            }
          />
        </Card>
      </div>
    )
  }
  if (result.status === "unauthorized" || result.status === "forbidden") {
    return (
      <div className="space-y-5">
        <DetailNavigation history={history} />
        <Card>
          {result.status === "unauthorized" ? (
            <UnauthorizedState
              action={
                <Link href="/login" className={buttonVariants()}>
                  Sign in
                </Link>
              }
            />
          ) : (
            <AccessDeniedState description="Your account cannot access this pickup request." />
          )}
        </Card>
      </div>
    )
  }
  if (
    result.status === "not-found" ||
    (history && !isCollectionHistoryStatus(result.request.status))
  )
    return (
      <div className="space-y-5">
        <DetailNavigation history={history} />
        <Card>
          <EmptyState
            title={
              history
                ? "Collection record not found"
                : "Assigned request not found"
            }
            description={
              history
                ? "This collection record is unavailable for your account."
                : "This request may no longer be assigned to your account."
            }
          />
        </Card>
      </div>
    )

  const request = result.request
  const pickup = request.pickup
  const phoneHref = request.isDemo ? null : telephoneHref(request.customer.phone)
  return (
    <div className="space-y-5">
      <DetailNavigation history={history} />
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="max-w-full min-w-0">
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            {history ? "Collection record" : "Pickup request"}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold break-words sm:text-3xl">
            {request.requestNumber}<DemoBadge record={request} />
          </h1>
          <div className="mt-3">
            <RequestStatusBadge status={request.status} />
          </div>
        </div>
        {history ? (
          <p className="text-sm font-semibold text-muted-foreground">
            Read-only history
          </p>
        ) : (
          <CollectPickupButton
            key={request.requestNumber}
            requestNumber={request.requestNumber}
            status={request.status}
          />
        )}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <UserRound aria-hidden="true" className="size-5 text-primary" />
            Customer information
          </h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <Definition label="Customer name">
              {request.customer.name || "Not recorded"}
            </Definition>
            {pickup.contactName &&
              pickup.contactName !== request.customer.name && (
                <Definition label="Pickup contact name">
                  {pickup.contactName}
                </Definition>
              )}
            <Definition label="Contact number">
              {request.customer.phone || "Not recorded"}
              {phoneHref && (
                <a
                  className={`${buttonVariants({ variant: "outline" })} mt-2 flex w-fit`}
                  href={phoneHref}
                >
                  <Phone aria-hidden="true" /> Call customer
                </a>
              )}
            </Definition>
            <Definition label="Pickup address">
              {pickup.address || "Not recorded"}
            </Definition>
            <Definition label="Service area">
              {pickup.serviceAreaName || "Not recorded"}
            </Definition>
            <div className="rounded-lg border bg-background p-3 sm:col-span-2">
              <Definition label="Customer pickup instructions">
                <span className="whitespace-pre-wrap">
                  {pickup.instructions || "No instructions provided"}
                </span>
              </Definition>
            </div>
          </dl>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <CalendarClock aria-hidden="true" className="size-5 text-primary" />
            Pickup information
          </h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <Definition label="Preferred pickup">
              {dateText(pickup.preferredDate)} ·{" "}
              {pickup.preferredTime || "Time not recorded"}
            </Definition>
            <Definition label="Scheduled pickup">
              {dateText(pickup.scheduledDate)} ·{" "}
              {pickup.scheduledTime || "Time not recorded"}
            </Definition>
            <Definition label="Collection recorded">
              {dateTimeText(request.collectionDate)}
            </Definition>
          </dl>
        </Card>
      </div>
      <OperatorWeightRecording
        key={request.requestNumber}
        request={request}
        readOnly={history}
      />
      <OperatorRecyclingBreakdown
        key={`recycling-${request.requestNumber}`}
        request={request}
        readOnly={history}
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <ClipboardList aria-hidden="true" className="size-5 text-primary" />
            Assignment information
          </h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <Definition label="Current operator">
              {request.operator?.name || "Not assigned"}
            </Definition>
            <Definition label="Assigned date">
              {request.operator?.assignedAt
                ? dateTimeText(request.operator.assignedAt)
                : "Not recorded"}
            </Definition>
            <Definition label="Request created">
              {dateTimeText(request.createdAt)}
            </Definition>
          </dl>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="text-lg font-extrabold">Request status history</h2>
          {request.timeline?.length ? (
            <ol className="mt-5 ml-1 border-l-2 border-border pl-4">
              {request.timeline.map((event, index) => (
                <li
                  key={`${event.status}-${event.at}-${index}`}
                  className="relative pb-5 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-[1.45rem] size-3 rounded-full border-2 border-card bg-primary"
                  />
                  <div>
                    <RequestStatusBadge status={event.status} />
                    {event.previousStatus && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Previous status:{" "}
                        {event.previousStatus
                          .replaceAll("_", " ")
                          .toLowerCase()}
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {dateTimeText(event.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              No status history is recorded.
            </p>
          )}
        </Card>
      </div>
      {!history && request.status !== "SCHEDULED" && (
        <p className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          Collection can be confirmed only while this request is scheduled.
          Payment and completion statuses are managed by their respective
          workflows.
        </p>
      )}
    </div>
  )
}
