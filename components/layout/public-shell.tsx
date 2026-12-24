import type { ReactNode } from "react"
import { PublicNavbar } from "./public-navbar"
import { PublicFooter } from "./public-footer"
import { ScrollMotion } from "./scroll-motion"
import type { NavigationLink } from "./navigation"
import { UniversalPickupRequestProvider } from "@/components/pickup/universal-pickup-request"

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
    <UniversalPickupRequestProvider>
    <div className="public-site flex min-h-svh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <PublicNavbar links={publicLinks} accountLink={login} action={register} />
      <main
        id="main-content"
        tabIndex={-1}
        className="public-content min-w-0 flex-1"
      >
        {children}
      </main>
      <ScrollMotion />
      <PublicFooter
        groups={[
          {
            title: "Quick Links",
            links: [
              { href: "/", label: "Home" },
              { href: "/about", label: "About Us" },
              { href: "/services", label: "Services" },
              { href: "/#how-it-works", label: "How It Works" },
              { href: "/#service-areas", label: "Service areas" },
              { href: "/#faq", label: "FAQ" },
            ],
          },
          {
            title: "Our Services",
            links: [
              { href: "/services#pickup", label: "Waste Collection" },
              { href: "/waste-categories", label: "Recycling" },
              { href: "#pickup-request", label: "Pickup Request", action: "pickup" },
              { href: "/services#how-it-works", label: "Waste Management" },
            ],
          },
        ]}
        accountLinks={[login, register]}
        legalLinks={[
          { href: "/privacy", label: "Privacy Policy" },
          { href: "/terms", label: "Terms & Conditions" },
        ]}
      />
    </div>
    </UniversalPickupRequestProvider>
  )
}
