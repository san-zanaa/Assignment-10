import Link from "next/link"
import { selectAdminData } from "@/app/admin/dashboard/actions"
import { Suspense } from "react"
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Leaf,
  MapPin,
  Recycle,
  Settings,
  Tags,
  UserRound,
  Users,
  Wallet,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { getAdminAnalytics, type AnalyticsData } from "@/lib/admin-analytics"
import { apiErrorMessage } from "@/lib/customer-api"
import { ErrorState, Skeleton } from "@/components/ui/states"

type AdminSection = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

const sections: readonly AdminSection[] = [
  {
    href: "/admin/requests",
    label: "Pickup requests",
    description: "Review, approve, assign and schedule customer requests.",
    icon: ClipboardList,
  },
  {
    href: "/admin/customers",
    label: "Customers",
    description: "Manage customer accounts and review their activity.",
    icon: Users,
  },
  {
    href: "/admin/operators",
    label: "Operators",
    description: "Create operator accounts and manage their access.",
    icon: UserRound,
  },
  {
    href: "/admin/categories",
    label: "Waste categories",
    description: "Maintain accepted materials and the price per kilogram.",
    icon: Tags,
  },
  {
    href: "/admin/service-areas",
    label: "Service areas",
    description: "Control the areas customers can book pickups in.",
    icon: MapPin,
  },
  {
    href: "/admin/payments",
    label: "Payments",
    description: "Review verified payments and transaction records.",
    icon: Wallet,
  },
  {
    href: "/admin/recycling",
    label: "Recycling records",
    description: "Inspect processed weights and recycling outcomes.",
    icon: Recycle,
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    description: "Explore collection, revenue and recycling reporting.",
    icon: BarChart3,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    description: "Update your profile and manage active sessions.",
    icon: Settings,
  },
]

async function AdminOverviewStats() {
  let data: AnalyticsData
  try {
    data = await getAdminAnalytics({ period: "30d", from: "", to: "" })
  } catch (error) {
    return (
      <Card>
        <ErrorState
          title="Platform overview could not be loaded"
          description={apiErrorMessage(error)}
          action={
            <Link
              href="/admin/dashboard"
              className={buttonVariants({ variant: "outline" })}
            >
              Retry
            </Link>
          }
        />
      </Card>
    )
  }
  const { overview, range, isDemo } = data
  const metrics = [
    {
      label: "Customer accounts",
      value: overview.totalCustomers,
      href: "/admin/customers",
    },
    {
      label: "Operators",
      value: `${overview.totalOperators} (${overview.activeOperators} active)`,
      href: "/admin/operators",
    },
    {
      label: "Pickup requests (30 days)",
      value: overview.totalPickupRequests,
      href: "/admin/requests",
    },
    {
      label: "Collected waste (30 days)",
      value: `${overview.totalCollectedWeight.toLocaleString("en-BD")} kg`,
      href: "/admin/recycling",
    },
    {
      label: "Pending requests (30 days)",
      value: overview.pendingPickupRequests,
      href: "/admin/requests",
    },
    {
      label: "Completed requests (30 days)",
      value: overview.completedPickupRequests,
      href: "/admin/requests",
    },
    {
      label: "Recyclable (30 days)",
      value: `${overview.totalRecyclableWeight.toLocaleString("en-BD")} kg`,
      href: "/admin/recycling",
    },
    {
      label: "Non-recyclable (30 days)",
      value: `${data.collections.nonRecyclableWeight.toLocaleString("en-BD")} kg`,
      href: "/admin/recycling",
    },
  ]
  return (
    <section aria-label="Platform overview" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">
          {isDemo ? "Demo overview" : "Platform overview"}
        </h2>
        <form action={selectAdminData}>
          <button
            type="submit"
            name="dataset"
            value={isDemo ? "live" : "demo"}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {isDemo ? "Return to live data" : "View demo data"}
          </button>
        </form>
        <span className="text-xs text-muted-foreground">
          Collection period {range.from} – {range.to}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, href }) => (
          <Link key={label} href={href}>
            <Card className="h-full p-4 hover:border-primary/40">
              <p className="text-sm font-semibold text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 text-2xl font-extrabold">{value}</p>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function AdminOverview({ name }: { name: string }) {
  return (
    <div className="space-y-5">
      <section
        id="overview"
        className="relative isolate overflow-hidden rounded-2xl bg-forest text-warm-white"
      >
        <div className="relative z-10 max-w-2xl p-5 sm:p-8 xl:p-10">
          <p className="mb-3 flex items-center gap-2 text-sm font-bold text-lime">
            <Leaf aria-hidden="true" className="size-4" /> EcoCycle
            administration
          </p>
          <h1 className="text-2xl leading-tight break-words sm:text-3xl xl:text-4xl">
            Welcome back, {name}!
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-mint sm:text-base">
            Review incoming pickup requests, keep operator and category data
            current, and follow the platform&apos;s collection and recycling
            performance.
          </p>
          <Link
            href="/admin/requests"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-6 h-auto min-h-12 bg-lime px-4 py-3 whitespace-normal text-ink hover:bg-mint focus-visible:outline-lime"
            )}
          >
            Review pickup requests <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-24" />
            ))}
          </div>
        }
      >
        <AdminOverviewStats />
      </Suspense>

      <section aria-label="Admin sections">
        <h2 className="sr-only">Admin sections</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sections.map(({ href, label, description, icon: Icon }) => (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Card className="flex h-full flex-col gap-3 p-5 transition-colors group-hover:border-primary/40 group-hover:bg-secondary/40">
                  <span
                    aria-hidden="true"
                    className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="font-extrabold">{label}</h3>
                  <p className="text-sm text-muted-foreground">{description}</p>
                  <span className="mt-auto flex items-center gap-1 text-sm font-bold text-primary">
                    Open{" "}
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
