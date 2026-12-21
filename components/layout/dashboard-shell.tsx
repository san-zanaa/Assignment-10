import type { ReactNode } from "react"
import { Brand } from "./brand"
import { NavigationLinks, type NavigationLink } from "./navigation"

export function DashboardShell({
  children,
  links,
  header,
}: {
  children: ReactNode
  links: readonly NavigationLink[]
  header?: ReactNode
}) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <aside className="bg-sidebar p-4 text-sidebar-foreground lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
        <Brand className="mb-4 focus-visible:outline-sidebar-ring" />
        <nav aria-label="Dashboard navigation">
          <NavigationLinks links={links} sidebar className="lg:flex-col" />
        </nav>
      </aside>
      <div className="min-w-0">
        {header && (
          <header className="border-b bg-card p-4 sm:px-8">{header}</header>
        )}
        <main id="main-content" tabIndex={-1} className="min-w-0 p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
