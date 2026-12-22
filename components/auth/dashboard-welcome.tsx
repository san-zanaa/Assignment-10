import { Leaf } from "lucide-react"
import { Brand } from "@/components/layout/brand"
import { SignOutButton } from "./sign-out-button"
import { ROLE_LABEL, type AppRole } from "@/lib/roles"
import type { SessionUser } from "@/lib/session"

const roleCopy: Record<AppRole, string> = {
  customer:
    "Your pickup requests, payments and recycling results will appear here as soon as they are available.",
  operator:
    "Requests assigned to you, pickup schedules and collection records will appear here.",
  admin:
    "Platform operations, categories, service areas and reporting will appear here.",
}

/**
 * Minimal honest landing for the three role dashboards. Operational content
 * arrives with its own implementation phases; this page only proves the
 * session and role boundary.
 */
export function DashboardWelcome({
  user,
  role,
}: {
  user: SessionUser
  role: AppRole
}) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-card">
        <div className="page-container flex min-h-16 items-center justify-between gap-4 py-3">
          <Brand className="text-primary" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-bold text-muted-foreground sm:inline">
              {ROLE_LABEL[role]} dashboard
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="flex-1">
        <section className="page-container section-spacing">
          <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-8 text-center shadow-[0_24px_60px_-45px_rgba(23,59,42,0.4)] sm:p-10">
            <span
              aria-hidden="true"
              className="mx-auto grid size-14 place-items-center rounded-xl bg-secondary text-primary"
            >
              <Leaf className="size-7" />
            </span>
            <p className="mt-5 text-sm font-bold uppercase tracking-wide text-primary">
              {ROLE_LABEL[role]} dashboard
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
              {roleCopy[role]}
            </p>
            <p className="mx-auto mt-6 max-w-md text-caption">
              Signed in as {user.email}
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
