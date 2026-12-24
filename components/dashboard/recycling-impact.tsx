import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import {
  ArrowDownToLine,
  CheckCircle2,
  CircleAlert,
  Leaf,
  Recycle,
  Scale,
  Sparkles,
} from "lucide-react"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import {
  getCustomerRecyclingImpact,
  type RecyclingImpact,
  type RecyclingImpactRecord,
} from "@/lib/customer-recycling-impact"

const weight = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })
const percent = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 1 })
const date = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})

function formatDate(value: string | null) {
  if (!value) return "Not recorded"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "Not recorded" : date.format(parsed)
}

function kilograms(value: number) {
  return `${weight.format(value)} kg`
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Scale
}) {
  return (
    <Card className="flex min-w-0 items-start gap-4 p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-2xl font-extrabold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </div>
    </Card>
  )
}

function SummaryCards({ impact }: { impact: RecyclingImpact }) {
  return (
    <section
      aria-label="Verified recycling summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <StatCard
        label="Total waste collected"
        value={kilograms(impact.summary.totalCollectedWeight)}
        detail="Actual weight from completed records"
        icon={Scale}
      />
      <StatCard
        label="Recyclable waste"
        value={kilograms(impact.summary.recyclableWeight)}
        detail="Processed and balanced category lines"
        icon={Recycle}
      />
      <StatCard
        label="Non-recyclable waste"
        value={kilograms(impact.summary.nonRecyclableWeight)}
        detail="Processed and balanced category lines"
        icon={ArrowDownToLine}
      />
      <StatCard
        label="Recycling rate"
        value={`${percent.format(impact.summary.recyclingRate)}%`}
        detail="Recyclable weight ÷ collected weight"
        icon={Leaf}
      />
      <StatCard
        label="Completed collections"
        value={impact.summary.completedCollections.toLocaleString("en-BD")}
        detail="Paid and fully processed requests"
        icon={CheckCircle2}
      />
    </section>
  )
}

function WasteSplit({ impact }: { impact: RecyclingImpact }) {
  const { recyclableWeight, nonRecyclableWeight, totalCollectedWeight } =
    impact.summary
  const recyclablePercent =
    totalCollectedWeight > 0
      ? (recyclableWeight / totalCollectedWeight) * 100
      : 0
  const nonRecyclablePercent =
    totalCollectedWeight > 0
      ? (nonRecyclableWeight / totalCollectedWeight) * 100
      : 0

  return (
    <section
      aria-labelledby="waste-split-heading"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
          <Recycle aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 id="waste-split-heading" className="text-lg font-extrabold">
            Collected waste breakdown
          </h2>
          <p className="text-sm text-muted-foreground">
            Recorded material weights from processed collections
          </p>
        </div>
      </div>

      <div
        role="img"
        aria-label={`${percent.format(recyclablePercent)} percent recyclable and ${percent.format(nonRecyclablePercent)} percent non-recyclable`}
        className="mt-6 flex h-4 overflow-hidden rounded-full bg-muted"
      >
        <span className="bg-leaf" style={{ width: `${recyclablePercent}%` }} />
        <span
          className="bg-lime"
          style={{ width: `${nonRecyclablePercent}%` }}
        />
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1 size-3 shrink-0 rounded-sm bg-leaf"
          />
          <div>
            <p className="text-sm font-bold">Recyclable</p>
            <p className="mt-1 text-xl font-extrabold">
              {kilograms(recyclableWeight)}
            </p>
            <p className="text-xs text-muted-foreground">
              {percent.format(recyclablePercent)}% of collected weight
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1 size-3 shrink-0 rounded-sm bg-lime"
          />
          <div>
            <p className="text-sm font-bold">Non-recyclable</p>
            <p className="mt-1 text-xl font-extrabold">
              {kilograms(nonRecyclableWeight)}
            </p>
            <p className="text-xs text-muted-foreground">
              {percent.format(nonRecyclablePercent)}% of collected weight
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function CategoryBreakdown({ impact }: { impact: RecyclingImpact }) {
  const maximum = Math.max(
    0,
    ...impact.categoryBreakdown.map((category) => category.collectedWeight)
  )
  return (
    <section
      aria-labelledby="category-breakdown-heading"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
          <ArrowDownToLine aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2
            id="category-breakdown-heading"
            className="text-lg font-extrabold"
          >
            By waste category
          </h2>
          <p className="text-sm text-muted-foreground">
            Actual collected weight by recorded category
          </p>
        </div>
      </div>
      {impact.categoryBreakdown.length ? (
        <ul className="mt-6 space-y-5">
          {impact.categoryBreakdown.map((category) => {
            const barWidth =
              maximum > 0 ? (category.collectedWeight / maximum) * 100 : 0
            return (
              <li key={category.categoryName}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-bold">
                    {category.categoryName}
                  </span>
                  <span className="shrink-0 font-extrabold">
                    {kilograms(category.collectedWeight)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-leaf"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {kilograms(category.recyclableWeight)} recyclable ·{" "}
                  {kilograms(category.nonRecyclableWeight)} non-recyclable
                </p>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-6 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
          Category totals will appear after completed recycling records are
          available.
        </p>
      )}
    </section>
  )
}

function MonthlyContribution({ impact }: { impact: RecyclingImpact }) {
  const max = Math.max(
    0,
    ...impact.monthlyRecycling.map((month) => month.recyclableWeight)
  )
  const monthLabel = (value: string) => {
    const [year, month] = value.split("-").map(Number)
    return new Intl.DateTimeFormat("en-BD", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)))
  }

  return (
    <section
      aria-labelledby="monthly-heading"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2 id="monthly-heading" className="text-lg font-extrabold">
        Monthly recycling contribution
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Recyclable weight in months with a recorded completion date
      </p>
      {impact.monthlyRecycling.length ? (
        <ul className="mt-6 grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {impact.monthlyRecycling.map((month) => {
            const barHeight =
              max > 0 ? Math.max(8, (month.recyclableWeight / max) * 100) : 0
            return (
              <li
                key={month.month}
                className="flex min-w-0 flex-col items-center gap-2"
              >
                <span className="text-xs font-bold">
                  {kilograms(month.recyclableWeight)}
                </span>
                <span className="flex h-28 w-full max-w-16 items-end overflow-hidden rounded-t-md bg-muted">
                  <span
                    aria-hidden="true"
                    className="w-full rounded-t-md bg-leaf"
                    style={{ height: `${barHeight}%` }}
                  />
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  {monthLabel(month.month)}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
          Monthly totals need completed records with a recorded completion date.
          Existing records without that date are not assigned to a month.
        </div>
      )}
    </section>
  )
}

function ProgressOverTime({ impact }: { impact: RecyclingImpact }) {
  if (impact.monthlyRecycling.length < 2) {
    return (
      <section
        aria-labelledby="progress-heading"
        className="rounded-xl border bg-card p-5 sm:p-6"
      >
        <h2 id="progress-heading" className="text-lg font-extrabold">
          Recycling progress over time
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cumulative recyclable weight by completed month
        </p>
        <p className="mt-6 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
          A progress trend will appear when verified recycling records span at
          least two recorded completion months.
        </p>
      </section>
    )
  }

  const points = impact.monthlyRecycling.map((month, index) => ({
    month: month.month,
    value: impact.monthlyRecycling
      .slice(0, index + 1)
      .reduce((total, entry) => total + entry.recyclableWeight, 0),
  }))
  const cumulative = points.at(-1)?.value ?? 0
  const max = Math.max(...points.map((point) => point.value))
  const coordinates = points.map((point, index) => {
    const x = 32 + (index / Math.max(points.length - 1, 1)) * 536
    const y = 170 - (max > 0 ? (point.value / max) * 140 : 0)
    return { ...point, x, y }
  })
  const line = coordinates.map(({ x, y }) => `${x},${y}`).join(" ")

  return (
    <section
      aria-labelledby="progress-heading"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2 id="progress-heading" className="text-lg font-extrabold">
        Recycling progress over time
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Cumulative recyclable weight by completed month
      </p>
      <figure className="mt-5">
        <svg
          role="img"
          aria-label={`Cumulative recyclable weight rose to ${kilograms(cumulative)} across ${points.length} recorded months`}
          viewBox="0 0 600 220"
          className="h-auto w-full overflow-visible"
        >
          <path
            d="M32 30V170H568"
            fill="none"
            stroke="currentColor"
            strokeOpacity=".18"
            strokeWidth="1.5"
          />
          <polyline
            points={line}
            fill="none"
            stroke="var(--leaf)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
          {coordinates.map((point) => (
            <circle
              key={point.month}
              cx={point.x}
              cy={point.y}
              r="5"
              fill="var(--forest)"
            />
          ))}
        </svg>
        <figcaption className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-3 lg:grid-cols-4">
          {coordinates.map((point) => (
            <span key={point.month} className="flex justify-between gap-2">
              <span>{point.month}</span>
              <span className="font-semibold text-foreground">
                {kilograms(point.value)}
              </span>
            </span>
          ))}
        </figcaption>
      </figure>
    </section>
  )
}

function ActivityRow({ record }: { record: RecyclingImpactRecord }) {
  return (
    <tr className="border-b last:border-b-0">
      <td className="px-4 py-3">
        <Link
          className="font-bold text-primary underline-offset-4 hover:underline"
          href={`/dashboard/my-requests/${encodeURIComponent(record.requestNumber)}`}
        >
          {record.requestNumber}<DemoBadge record={record} />
        </Link>
      </td>
      <td className="px-4 py-3 font-semibold">{record.categoryName}</td>
      <td className="px-4 py-3 whitespace-nowrap">
        {kilograms(record.actualWeight)}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        {kilograms(record.recyclableWeight)}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        {kilograms(record.nonRecyclableWeight)}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        {formatDate(record.collectionDate)}
      </td>
    </tr>
  )
}

function ActivityCard({ record }: { record: RecyclingImpactRecord }) {
  return (
    <article className="rounded-lg border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Request</p>
          <Link
            className="font-bold text-primary underline-offset-4 hover:underline"
            href={`/dashboard/my-requests/${encodeURIComponent(record.requestNumber)}`}
          >
            {record.requestNumber}<DemoBadge record={record} />
          </Link>
        </div>
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-bold text-secondary-foreground">
          {record.categoryName}
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Collected</dt>
          <dd className="mt-1 font-semibold">
            {kilograms(record.actualWeight)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Recyclable</dt>
          <dd className="mt-1 font-semibold">
            {kilograms(record.recyclableWeight)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Non-recyclable</dt>
          <dd className="mt-1 font-semibold">
            {kilograms(record.nonRecyclableWeight)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Collection date</dt>
          <dd className="mt-1 font-semibold">
            {formatDate(record.collectionDate)}
          </dd>
        </div>
      </dl>
    </article>
  )
}

function RecentActivity({ impact }: { impact: RecyclingImpact }) {
  return (
    <section
      aria-labelledby="recent-recycling-heading"
      className="overflow-hidden rounded-xl border bg-card"
    >
      <div className="p-5 sm:p-6">
        <h2 id="recent-recycling-heading" className="text-lg font-extrabold">
          Recent completed recycling
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Processed category lines from your verified collections
        </p>
      </div>
      {impact.recentRecords.length ? (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table
              aria-label="Recent recycling activity"
              className="w-full border-collapse text-left text-sm"
            >
              <thead className="bg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Request ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Waste category
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Actual collected
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Recyclable
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Non-recyclable
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    Collection date
                  </th>
                </tr>
              </thead>
              <tbody>
                {impact.recentRecords.map((record, index) => (
                  <ActivityRow
                    key={`${record.requestNumber}-${record.categoryName}-${index}`}
                    record={record}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-4 md:hidden">
            {impact.recentRecords.map((record, index) => (
              <ActivityCard
                key={`${record.requestNumber}-${record.categoryName}-${index}`}
                record={record}
              />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title="No completed recycling records yet"
          description="Completed, paid collections with processed and balanced category weights will appear here."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/dashboard/my-requests"
            >
              View my requests
            </Link>
          }
        />
      )}
    </section>
  )
}

export function RecyclingImpactLoading() {
  return (
    <div
      role="status"
      aria-label="Loading recycling impact"
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-32" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  )
}

export async function RecyclingImpactContent() {
  let impact: RecyclingImpact
  try {
    impact = await getCustomerRecyclingImpact()
  } catch {
    return (
      <Card>
        <ErrorState
          title="Recycling impact could not be loaded"
          description="Your verified recycling records are unavailable right now. Please try again."
          action={
            <Link
              className={buttonVariants({ variant: "outline" })}
              href="/dashboard/recycling-impact"
            >
              Try again
            </Link>
          }
        />
      </Card>
    )
  }

  if (impact.summary.completedCollections === 0) {
    return (
      <div className="space-y-6">
        <SummaryCards impact={impact} />
        <Card>
          <EmptyState
            title="Your recycling impact will appear here"
            description="There are no completed, paid recycling records with verified weights yet. Estimated pickup weights are not included."
            action={
              <Link
                className={buttonVariants({ variant: "outline" })}
                href="/dashboard/my-requests"
              >
                View my requests
              </Link>
            }
          />
          <div className="mx-5 mb-5 flex items-start gap-3 rounded-lg bg-secondary/60 p-4 text-sm text-secondary-foreground sm:mx-6">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0"
            />
            <p>
              Environmental conversion metrics are not available because the
              platform has no verified conversion factors configured.
            </p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <SummaryCards impact={impact} />

      <div className="grid gap-4 xl:grid-cols-2">
        <WasteSplit impact={impact} />
        <CategoryBreakdown impact={impact} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <MonthlyContribution impact={impact} />
        <ProgressOverTime impact={impact} />
      </div>
      <section className="flex items-start gap-3 rounded-xl border border-leaf/20 bg-secondary/60 p-4 sm:p-5">
        <Sparkles
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-leaf"
        />
        <div>
          <h2 className="font-bold">Verified weight, clear impact</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This page reports recorded material weights only. CO₂ savings,
            trees, and energy metrics need approved environmental conversion
            factors that are not configured in the platform.
          </p>
        </div>
      </section>
      <RecentActivity impact={impact} />
    </div>
  )
}
