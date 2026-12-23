import Link from "next/link"
import type { ReactNode } from "react"
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react"
import { CollectPickupButton } from "@/components/operator/collect-pickup-button"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { EmptyState, ErrorState } from "@/components/ui/states"
import { getOperatorRequest } from "@/lib/operator-requests"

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
const weightFormat = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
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
}: {
  requestNumber: string
}) {
  let request
  try {
    request = await getOperatorRequest(requestNumber)
  } catch {
    return (
      <Card>
        <ErrorState
          title="Request details unavailable"
          description="We couldn’t load this assigned request. Try again in a moment."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href={`/operator/requests/${encodeURIComponent(requestNumber)}`}
            >
              Try again
            </Link>
          }
        />
      </Card>
    )
  }
  if (!request)
    return (
      <Card>
        <EmptyState
          title="Assigned request not found"
          description="This request may no longer be assigned to your account."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/operator/requests"
            >
              Back to assigned requests
            </Link>
          }
        />
      </Card>
    )

  const pickup = request.pickup
  return (
    <div className="space-y-5">
      <Link
        href="/operator/requests"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft aria-hidden="true" /> Assigned pickup requests
      </Link>
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Pickup request
          </p>
          <h1 className="mt-1 text-2xl font-extrabold break-all sm:text-3xl">
            {request.requestNumber}
          </h1>
          <div className="mt-3">
            <RequestStatusBadge status={request.status} />
          </div>
        </div>
        {request.status === "SCHEDULED" && (
          <CollectPickupButton requestNumber={request.requestNumber} />
        )}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <UserRound aria-hidden="true" className="size-5 text-primary" />
            Customer information
          </h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <Definition label="Customer name">
              {request.customer.name}
            </Definition>
            <Definition label="Contact number">
              {request.customer.phone ? (
                <a
                  className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                  href={`tel:${request.customer.phone}`}
                >
                  <Phone aria-hidden="true" className="size-3.5" />
                  {request.customer.phone}
                </a>
              ) : (
                "Not recorded"
              )}
            </Definition>
            <Definition label="Pickup address">
              {pickup.address || "Not recorded"}
            </Definition>
            <Definition label="Service area">
              {pickup.serviceAreaName || "Not recorded"}
            </Definition>
          </dl>
        </Card>
        <Card className="p-5 sm:p-6">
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
            <Definition label="Customer instructions">
              {pickup.instructions || "No instructions provided"}
            </Definition>
            <Definition label="Collection recorded">
              {dateTimeText(request.collectionDate)}
            </Definition>
          </dl>
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-bold">
              Waste categories and estimated weight
            </h3>
            <ul className="mt-3 grid gap-2">
              {request.categories.map((category, index) => (
                <li
                  key={`${category.categoryName}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <span className="font-semibold">{category.categoryName}</span>
                  <span className="text-muted-foreground">
                    Estimated{" "}
                    {typeof category.estimatedWeight === "number"
                      ? `${weightFormat.format(category.estimatedWeight)} kg`
                      : "not recorded"}
                    {typeof category.actualWeight === "number"
                      ? ` · Actual ${weightFormat.format(category.actualWeight)} kg`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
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
            <Definition label="Pickup address">
              <span className="inline-flex items-start gap-1.5">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                {pickup.address || "Not recorded"}
              </span>
            </Definition>
          </dl>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-extrabold">Request status history</h2>
          {request.timeline?.length ? (
            <ol className="mt-5 space-y-4">
              {request.timeline.map((event, index) => (
                <li
                  key={`${event.status}-${event.at}-${index}`}
                  className="relative flex gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary"
                  />
                  <div>
                    <p className="text-sm font-bold">
                      {event.status.replaceAll("_", " ")}
                    </p>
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
      {request.status !== "SCHEDULED" && (
        <p className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          Collection can be confirmed only while this request is scheduled.
          Payment and completion statuses are managed by their respective
          workflows.
        </p>
      )}
    </div>
  )
}
