import Link from "next/link"
import { Brand } from "./brand"
import type { NavigationLink } from "./navigation"

type FooterGroup = { title: string; links: readonly NavigationLink[] }
type Contact = { label: string; value: string }

export function PublicFooter({
  groups,
  contacts = [],
}: {
  groups: readonly FooterGroup[]
  contacts?: readonly Contact[]
}) {
  return (
    <footer className="bg-forest text-warm-white">
      <div className="page-container py-10 sm:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Brand className="focus-visible:outline-lime" />
            <p className="max-w-xs text-sm leading-relaxed text-mint">
              Smart waste collection and recycling platform.
            </p>
            {contacts.length === 0 && (
              <p className="text-sm text-mint">
                Contact details will be published before service launch.
              </p>
            )}
          </div>
          {groups.map((group) => (
            <nav
              key={group.title}
              aria-label={group.title}
              className="space-y-3"
            >
              <h2 className="text-label text-mint">{group.title}</h2>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="inline-block rounded-sm py-1 text-sm hover:underline focus-visible:outline-lime"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {contacts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-label text-mint">Contact</h2>
              <dl className="space-y-2 text-sm">
                {contacts.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="font-bold">{label}</dt>
                    <dd className="break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
        <div className="mt-8 border-t border-sidebar-border pt-5 text-xs text-mint">
          © {new Date().getFullYear()} Smart Waste Collection & Recycling
        </div>
      </div>
    </footer>
  )
}
