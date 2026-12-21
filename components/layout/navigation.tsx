"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export type NavigationLink = { href: string; label: string }

export function NavigationLinks({
  links,
  className,
  onNavigate,
  sidebar = false,
}: {
  links: readonly NavigationLink[]
  className?: string
  onNavigate?: () => void
  sidebar?: boolean
}) {
  const pathname = usePathname()
  return (
    <ul className={cn("flex flex-wrap gap-1", className)}>
      {links.map(({ href, label }) => {
        const active = pathname === href
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold",
                sidebar
                  ? "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-sidebar-ring"
                  : "hover:bg-secondary hover:text-secondary-foreground",
                active &&
                  (sidebar
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "bg-secondary text-secondary-foreground")
              )}
            >
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
