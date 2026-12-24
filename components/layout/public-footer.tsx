import Image from "next/image"
import Link from "next/link"
import {
  BriefcaseBusiness,
  Camera,
  Mail,
  MapPin,
  Phone,
  UsersRound,
  Video,
  type LucideIcon,
} from "lucide-react"
import { Brand } from "./brand"
import type { NavigationLink } from "./navigation"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"

type FooterGroup = {
  title: string
  links: readonly (NavigationLink & { action?: "pickup" })[]
}
type Contact = { label: string; value: string; href?: string; icon?: LucideIcon }

const footerLink =
  "inline-flex min-h-8 items-center rounded-sm py-1 text-sm leading-relaxed text-mint underline-offset-4 transition-colors hover:text-lime hover:underline focus-visible:outline-lime sm:min-h-7"

function getPublicContacts(): Contact[] {
  const email = process.env.PUBLIC_CONTACT_EMAIL?.trim()
  const phone = process.env.PUBLIC_CONTACT_PHONE?.trim()
  const location = process.env.PUBLIC_CONTACT_LOCATION?.trim()
  const contacts: Contact[] = []

  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    contacts.push({
      label: "Email",
      value: email,
      href: `mailto:${encodeURIComponent(email).replace("%40", "@")}`,
      icon: Mail,
    })
  }

  const phoneNumber = phone?.replace(/[().\s-]/g, "")
  if (phone && phoneNumber && /^\+?\d{7,15}$/.test(phoneNumber)) {
    contacts.push({
      label: "Phone",
      value: phone,
      href: `tel:${phoneNumber}`,
      icon: Phone,
    })
  }

  if (location) {
    contacts.push({ label: "Location", value: location, icon: MapPin })
  }

  return contacts
}

function getPublicSocialLinks() {
  const profiles = [
    {
      label: "Facebook",
      domain: "facebook.com",
      url: process.env.PUBLIC_FACEBOOK_URL,
      icon: UsersRound,
    },
    {
      label: "Instagram",
      domain: "instagram.com",
      url: process.env.PUBLIC_INSTAGRAM_URL,
      icon: Camera,
    },
    {
      label: "LinkedIn",
      domain: "linkedin.com",
      url: process.env.PUBLIC_LINKEDIN_URL,
      icon: BriefcaseBusiness,
    },
    {
      label: "YouTube",
      domain: "youtube.com",
      url: process.env.PUBLIC_YOUTUBE_URL,
      icon: Video,
    },
  ]

  return profiles.flatMap(({ label, domain, url, icon }) => {
    const value = url?.trim()
    if (!value || !URL.canParse(value)) return []

    const parsed = new URL(value)
    const isProfile =
      parsed.protocol === "https:" &&
      (parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`)) &&
      !parsed.username &&
      !parsed.password &&
      parsed.pathname !== "/"

    return isProfile ? [{ label, href: parsed.href, icon }] : []
  })
}

export function PublicFooter({
  groups,
  contacts = getPublicContacts(),
  accountLinks = [],
  legalLinks = [],
}: {
  groups: readonly FooterGroup[]
  contacts?: readonly Contact[]
  accountLinks?: readonly NavigationLink[]
  legalLinks?: readonly NavigationLink[]
}) {
  const socialLinks = getPublicSocialLinks()

  return (
    <footer className="relative isolate overflow-hidden bg-forest text-warm-white">
      <Image
        src="/illustrations/footer-grove.svg"
        fill
        sizes="100vw"
        alt=""
        unoptimized
        className="pointer-events-none -z-10 object-cover object-bottom opacity-25"
      />

      <div className="relative">
        <div className="page-container grid grid-cols-1 gap-x-4 gap-y-6 pt-8 pb-7 min-[320px]:grid-cols-2 sm:gap-x-6 sm:pt-10 sm:pb-9 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-8">
          <div data-reveal="" className="min-w-0 min-[320px]:max-sm:col-span-2">
            <Brand className="flex gap-2 text-warm-white focus-visible:outline-lime [&_picture]:rounded-lg [&_picture]:bg-warm-white" />
            <p className="mt-2 max-w-xs leading-relaxed text-mint">
              Smart waste collection and responsible recycling, designed for
              cleaner homes and healthier neighbourhoods.
            </p>

            {socialLinks.length > 0 && (
              <nav aria-label="Social media" className="mt-3">
                <ul className="flex flex-wrap gap-2">
                  {socialLinks.map(({ label, href, icon: Icon }) => (
                    <li key={label}>
                      <a
                        href={href}
                        aria-label={label}
                        title={label}
                        className="grid size-10 place-items-center rounded-full border border-mint/40 text-mint transition-colors hover:border-lime hover:bg-lime hover:text-ink focus-visible:outline-lime motion-safe:transition-[background-color,border-color,color,transform] motion-safe:hover:-translate-y-0.5"
                      >
                        <Icon aria-hidden="true" className="size-5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {accountLinks.length > 0 && (
              <nav aria-label="Footer account links" className="mt-2">
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {accountLinks.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className={`${footerLink} font-semibold`}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>

          {groups.map(({ title, links }) => (
            <nav key={title} data-reveal="" aria-label={title} className="min-w-0">
              <h2 className="mb-2 text-base font-bold text-warm-white sm:text-lg">
                {title}
              </h2>
              <ul className="grid">
                {links.map(({ href, label, action }) => (
                  <li key={href}>
                    {action === "pickup" ? (
                      <UniversalPickupRequestTrigger
                        variant="ghost"
                        size="sm"
                        className={`${footerLink} px-0 font-medium`}
                      >
                        {label}
                      </UniversalPickupRequestTrigger>
                    ) : (
                      <Link href={href} className={footerLink}>
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div data-reveal="" className="min-w-0 min-[320px]:max-sm:col-span-2">
            <h2 className="mb-2 text-base font-bold text-warm-white sm:text-lg">
              Contact Information
            </h2>
            {contacts.length > 0 ? (
              <dl className="grid gap-3 text-sm text-mint">
                {contacts.map(({ label, value, href, icon: Icon }) => (
                  <div key={label} className="flex min-w-0 items-start gap-3">
                    {Icon && (
                      <Icon
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-lime"
                      />
                    )}
                    <div className="min-w-0">
                      <dt className="font-semibold text-warm-white">{label}</dt>
                      <dd className="mt-1 break-words">
                        {href ? (
                          <a
                            href={href}
                            className="rounded-sm underline-offset-4 hover:text-lime hover:underline focus-visible:outline-lime"
                          >
                            {value}
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="max-w-xs text-sm leading-relaxed text-mint">
                Contact details will be published before service launch.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="relative border-t border-light-green/30 bg-ink/45">
        <div className="page-container flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-sm text-mint">
            © {new Date().getFullYear()} EcoCycle · Smart Waste Collection &amp;
            Recycling
          </p>
          {legalLinks.length > 0 && (
            <nav aria-label="Legal links" className="shrink-0">
              <ul className="flex flex-wrap gap-x-5 gap-y-1">
                {legalLinks.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={footerLink}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </footer>
  )
}
