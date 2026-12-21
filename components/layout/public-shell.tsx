import type { ReactNode } from "react"
import { PublicNavbar } from "./public-navbar"
import { PublicFooter } from "./public-footer"
import type { NavigationLink } from "./navigation"

// Future public routes are added here with their implementations.
const publicLinks: readonly NavigationLink[] = [{ href: "/", label: "Home" }]

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <PublicNavbar links={publicLinks} />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
        {children}
      </main>
      <PublicFooter groups={[{ title: "Explore", links: publicLinks }]} />
    </div>
  )
}
