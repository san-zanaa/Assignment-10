"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  UserRound,
} from "lucide-react"
import { signOutToLogin } from "@/lib/auth-client"
import { ROLE_DASHBOARD, ROLE_LABEL, type AppRole } from "@/lib/roles"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const profileLinks: Record<AppRole, string> = {
  customer: "/dashboard/profile",
  admin: "/admin/settings",
  operator: "/operator/profile",
}

const itemClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-semibold outline-none data-highlighted:bg-secondary data-highlighted:text-secondary-foreground data-disabled:opacity-50"

export function PublicAccountMenu({
  name,
  role,
}: {
  name: string
  role: AppRole | null
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"

  async function logout() {
    if (pending) return
    setPending(true)
    setError(false)
    try {
      await signOutToLogin()
    } catch {
      setError(true)
      setPending(false)
    }
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Account menu for ${name}`}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "max-w-full min-w-0 gap-1 px-1 sm:gap-2 sm:px-2"
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-primary sm:size-9"
        >
          {initials}
        </span>
        <span className="max-w-16 truncate text-sm sm:max-w-32 lg:max-w-28 xl:max-w-44">
          {name}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="w-64 max-w-[calc(100vw-2rem)] rounded-xl border bg-card p-2 text-card-foreground shadow-lg outline-none">
            <div className="border-b px-3 py-2">
              <p className="text-sm font-bold break-words">{name}</p>
              {role && (
                <p className="text-xs text-muted-foreground">
                  {ROLE_LABEL[role]}
                </p>
              )}
            </div>
            {role && (
              <>
                <Menu.LinkItem
                  render={<Link href={ROLE_DASHBOARD[role]} />}
                  closeOnClick
                  className={itemClass}
                >
                  <LayoutDashboard aria-hidden="true" className="size-4" />{" "}
                  Dashboard
                </Menu.LinkItem>
                <Menu.LinkItem
                  render={<Link href={profileLinks[role]} />}
                  closeOnClick
                  className={itemClass}
                >
                  <UserRound aria-hidden="true" className="size-4" /> Profile
                </Menu.LinkItem>
              </>
            )}
            <Menu.Item
              disabled={pending}
              closeOnClick={false}
              onClick={logout}
              className={cn(itemClass, "text-destructive")}
            >
              {pending ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <LogOut aria-hidden="true" className="size-4" />
              )}
              {pending ? "Signing out…" : "Logout"}
            </Menu.Item>
            {error && (
              <p role="alert" className="px-3 py-2 text-xs text-destructive">
                Sign out failed. Try again.
              </p>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
