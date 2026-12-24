"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Menu } from "lucide-react"
import { Brand } from "./brand"
import { NavigationLinks, type NavigationLink } from "./navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { authClient } from "@/lib/auth-client"
import { readRole } from "@/lib/roles"
import { PublicAccountMenu } from "./public-account-menu"
import { NotificationBell } from "@/components/notifications/notification-bell"

export function PublicNavbar({
  links,
  accountLink,
  action,
}: {
  links: readonly NavigationLink[]
  accountLink?: NavigationLink
  action?: NavigationLink
}) {
  const [open, setOpen] = useState(false)
  const { data, isPending, error, refetch } = authClient.useSession()
  const user = data?.user
  const expiresAt = data?.session?.expiresAt
  const unavailable = error && error.status !== 401
  const showGuestLinks = !isPending && !user && !unavailable

  // Better Auth already refreshes on focus and auth mutations. Recheck once
  // when the known session expires if the public layout stays mounted.
  useEffect(() => {
    if (!expiresAt) return
    const remaining = new Date(expiresAt).getTime() - Date.now()
    if (!Number.isFinite(remaining)) return
    const timer = window.setTimeout(
      () => void refetch(),
      Math.max(0, remaining)
    )
    return () => window.clearTimeout(timer)
  }, [expiresAt, refetch])

  return (
    <header className="border-b bg-card">
      <div className="page-container flex min-h-20 items-center justify-between gap-4 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Brand className="text-primary" />
        <nav
          aria-label="Main navigation"
          className="hidden items-center justify-center lg:flex"
        >
          <NavigationLinks links={links} />
        </nav>
        <div className="flex min-w-0 items-center justify-end gap-2">
          <nav
            aria-label="Account navigation"
            className="flex min-w-0 items-center justify-end gap-2"
          >
            {isPending && !user ? (
              <span role="status" className="flex items-center gap-2">
                <span className="sr-only">Checking account</span>
                <span
                  aria-hidden="true"
                  className="size-8 animate-pulse rounded-full bg-secondary motion-reduce:animate-none"
                />
                <span
                  aria-hidden="true"
                  className="hidden h-4 w-20 animate-pulse rounded bg-secondary motion-reduce:animate-none sm:block"
                />
              </span>
            ) : unavailable ? (
              <button
                type="button"
                onClick={() => void refetch()}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Retry account
              </button>
            ) : user ? (
              <>
                {readRole(user) && <NotificationBell role={readRole(user)!} />}
              <PublicAccountMenu
                key={user.id}
                name={user.name}
                role={readRole(user)}
              />
              </>
            ) : (
              showGuestLinks && (
                <div className="hidden items-center gap-2 lg:flex">
                  {accountLink && (
                    <Link
                      href={accountLink.href}
                      className={buttonVariants({ variant: "ghost" })}
                    >
                      {accountLink.label}
                    </Link>
                  )}
                  {action && (
                    <Link href={action.href} className={buttonVariants()}>
                      {action.label}
                    </Link>
                  )}
                </div>
              )
            )}
          </nav>
          <div className="shrink-0 lg:hidden">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger
                aria-label="Open navigation"
                className={buttonVariants({ variant: "outline", size: "icon" })}
              >
                <Menu aria-hidden="true" className="size-5" />
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>EcoCycle navigation</DialogTitle>
                <DialogDescription className="sr-only">
                  Choose a page to visit.
                </DialogDescription>
                <nav aria-label="Mobile navigation" className="mt-6 space-y-3">
                  <NavigationLinks
                    links={links}
                    className="flex-col"
                    onNavigate={() => setOpen(false)}
                  />
                  {showGuestLinks && accountLink && (
                    <Link
                      href={accountLink.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "w-full"
                      )}
                    >
                      {accountLink.label}
                    </Link>
                  )}
                  {showGuestLinks && action && (
                    <Link
                      href={action.href}
                      onClick={() => setOpen(false)}
                      className={cn(buttonVariants(), "w-full")}
                    >
                      {action.label}
                    </Link>
                  )}
                </nav>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </header>
  )
}
