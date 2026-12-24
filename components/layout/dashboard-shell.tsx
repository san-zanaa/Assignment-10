"use client"

import type { ReactNode } from "react"
import { useContext, useState, useSyncExternalStore } from "react"
import { DashboardData } from "./dashboard-data"
import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutGrid,
  Truck,
  ClipboardList,
  Wallet,
  Leaf,
  UserRound,
  Users,
  CalendarDays,
  Scale,
  Recycle,
  MapPin,
  Tags,
  ChartNoAxesCombined,
  Settings,
  Menu,
  ArrowUpRight,
  Bell,
} from "lucide-react"
import { Brand } from "./brand"
import { SignOutButton } from "@/components/auth/sign-out-button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ROLE_LABEL, type AppRole } from "@/lib/roles"
import { NotificationBell } from "@/components/notifications/notification-bell"
import {
  UniversalPickupRequestProvider,
  UniversalPickupRequestTrigger,
} from "@/components/pickup/universal-pickup-request"

const links = [
  { href: "#overview", label: "Overview", icon: LayoutGrid },
  {
    href: "#new-pickup-request",
    label: "New Pickup Request",
    icon: Truck,
    pickupAction: true,
  },
  { href: "/dashboard/my-requests", label: "My Requests", icon: ClipboardList },
  {
    href: "/dashboard/payment-history",
    label: "Payment History",
    icon: Wallet,
  },
  {
    href: "/dashboard/recycling-impact",
    label: "Recycling Impact",
    icon: Leaf,
  },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
]

const operatorLinks = [
  { href: "#overview", label: "Overview", icon: LayoutGrid },
  { href: "/operator/schedule", label: "Pickup Schedule", icon: CalendarDays },
  {
    href: "/operator/requests",
    label: "Assigned Requests",
    icon: ClipboardList,
  },
  { href: "/operator/history", label: "Collection History", icon: Scale },
  { href: "/operator/recycling", label: "Recycling", icon: Leaf },
  { href: "/operator/notifications", label: "Notifications", icon: Bell },
  { href: "/operator/profile", label: "Operator Profile", icon: UserRound },
]

const adminLinks = [
  { href: "#overview", label: "Overview", icon: LayoutGrid },
  { href: "/admin/requests", label: "Pickup Requests", icon: ClipboardList },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/operators", label: "Operators", icon: UserRound },
  { href: "/admin/categories", label: "Waste Categories", icon: Tags },
  { href: "/admin/service-areas", label: "Service Areas", icon: MapPin },
  { href: "/admin/payments", label: "Payments", icon: Wallet },
  { href: "/admin/recycling", label: "Recycling", icon: Recycle },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]
type DashboardLink = (typeof links)[number]

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback)
  return () => window.removeEventListener("hashchange", callback)
}

function DashboardNavigation({
  active,
  overviewPage,
  onSelect,
  links,
  dashboardPath,
}: {
  active: string
  overviewPage: boolean
  onSelect: (href: string) => void
  links: DashboardLink[]
  dashboardPath: string
}) {
  return (
    <nav aria-label="Dashboard navigation">
      <ul className="grid gap-1.5">
        {links.map(({ href, label, icon: Icon, pickupAction }) => (
          <li key={href}>
            {pickupAction ? (
              <UniversalPickupRequestTrigger
                variant="ghost"
                className="flex min-h-12 w-full justify-start gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-mint hover:bg-sidebar-border hover:text-warm-white focus-visible:outline-sidebar-ring"
                onClick={() => onSelect(href)}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </UniversalPickupRequestTrigger>
            ) : (
              <a
                href={
                  href.startsWith("#") && !overviewPage
                    ? `${dashboardPath}${href}`
                    : href
                }
                onClick={() => onSelect(href)}
                aria-current={active === href ? "location" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-sidebar-ring",
                  active === href
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-mint hover:bg-sidebar-border hover:text-warm-white"
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function DashboardShell({
  children,
  name,
  role = "customer",
}: {
  children: ReactNode
  name: string
  role?: AppRole
}) {
  const isDemo = useContext(DashboardData)
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const dashboardPath =
    role === "admin"
      ? "/admin/dashboard"
      : role === "operator"
        ? "/operator/dashboard"
        : "/dashboard"
  const roleLinks =
    role === "admin" ? adminLinks : role === "operator" ? operatorLinks : links
  const overviewPage = pathname === dashboardPath
  const hash = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash || "#overview",
    () => "#overview"
  )
  const active = overviewPage
    ? hash
    : pathname.startsWith("/dashboard/my-requests")
      ? "/dashboard/my-requests"
      : pathname
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || ROLE_LABEL[role][0]

  function select() {
    setOpen(false)
  }

  const sidebar = (
    <>
      <Brand className="mb-10 gap-2 text-warm-white focus-visible:outline-sidebar-ring [&_picture]:rounded-lg [&_picture]:bg-warm-white" />
      <p className="mb-3 px-3 text-xs font-bold tracking-wider text-mint uppercase">
        {role === "admin"
          ? "Admin workspace"
          : role === "operator"
            ? "Operator workspace"
            : "Customer workspace"}
      </p>
      <DashboardNavigation
        active={active}
        overviewPage={overviewPage}
        onSelect={select}
        links={roleLinks}
        dashboardPath={dashboardPath}
      />
      <div className="mt-auto space-y-4 pt-10">
        <Link
          href="/"
          className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-mint hover:bg-sidebar-border hover:text-warm-white"
        >
          Visit website <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <div className="border-t border-sidebar-border pt-4">
          <SignOutButton
            label="Logout"
            className="h-11 w-full justify-start border-sidebar-border bg-transparent text-warm-white hover:bg-sidebar-border hover:text-warm-white focus-visible:outline-sidebar-ring"
          />
        </div>
      </div>
    </>
  )

  return (
    <UniversalPickupRequestProvider>
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <aside className="hidden min-w-0 flex-col bg-sidebar px-5 py-6 text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-svh lg:overflow-y-auto">
        {sidebar}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-17 items-center justify-between gap-3 border-b bg-card px-4 py-3 sm:px-7 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger
                aria-label="Open dashboard navigation"
                className={cn(
                  buttonVariants({ variant: "outline", size: "icon" }),
                  "shrink-0 lg:hidden"
                )}
              >
                <Menu aria-hidden="true" className="size-5" />
              </DialogTrigger>
              <DialogContent className="flex min-h-[min(36rem,85svh)] max-w-xs flex-col bg-sidebar pr-6 text-sidebar-foreground [&>button]:text-warm-white">
                <DialogTitle className="sr-only">
                  {ROLE_LABEL[role]} dashboard menu
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Navigate your EcoCycle account.
                </DialogDescription>
                {sidebar}
              </DialogContent>
            </Dialog>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground">
                {role === "admin"
                  ? "Admin dashboard"
                  : role === "operator"
                    ? "Operator dashboard"
                    : "Customer dashboard"}
                <DemoBadge record={{ isDemo }} />
              </p>
              <p className="truncate text-base font-extrabold sm:text-lg">
                {roleLinks.find((link) => link.href === active)?.label ||
                  "Overview"}
              </p>
            </div>
          </div>
          <NotificationBell role={role} />
          {role === "customer" && <UniversalPickupRequestTrigger
            size="sm"
            variant="outline"
            className="shrink-0 border-forest/20 text-forest hover:bg-mint"
          >
            <Truck aria-hidden="true" className="size-4" />
            <span className="hidden min-[480px]:inline">New pickup</span>
            <span className="sr-only min-[480px]:hidden">New pickup request</span>
          </UniversalPickupRequestTrigger>}
          <Link
            href={
              role === "admin"
                ? "/admin/settings"
                : role === "operator"
                  ? "/operator/profile"
                  : "/dashboard/profile"
            }
            onClick={select}
            className="flex min-w-0 items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-secondary sm:gap-3"
            aria-label={`View profile for ${name}`}
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-extrabold text-primary"
            >
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block max-w-18 truncate text-sm font-bold sm:max-w-44">
                {name}
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                {ROLE_LABEL[role]}
              </span>
            </span>
          </Link>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-[96rem] min-w-0 space-y-7 p-4 sm:p-7 lg:p-8 [&_[id]]:scroll-mt-24"
        >
          {children}
        </main>
      </div>
    </div>
    </UniversalPickupRequestProvider>
  )
}
