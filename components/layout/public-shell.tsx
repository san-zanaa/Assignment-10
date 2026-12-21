import type { ReactNode } from "react"
import { PublicNavbar } from "./public-navbar"
import { PublicFooter } from "./public-footer"
import type { NavigationLink } from "./navigation"

const publicLinks: readonly NavigationLink[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Categories" },
]
const login = { href: "/login", label: "Login" }
const register = { href: "/register", label: "Register" }

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <PublicNavbar links={publicLinks} accountLink={login} action={register} />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
        {children}
      </main>
      <PublicFooter
        groups={[
          { title: "Explore", links: publicLinks },
          {
            title: "Collection",
            links: [
              { href: "/#how-it-works", label: "How it works" },
              { href: "/#service-areas", label: "Service areas" },
              { href: "/#faq", label: "FAQ" },
            ],
          },
          {
            title: "Information",
            links: [
              { href: "/privacy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
              login,
              register,
            ],
          },
        ]}
      />
    </div>
  )
}
