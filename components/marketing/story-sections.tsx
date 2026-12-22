import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  Leaf,
  MapPin,
  ShieldCheck,
  Scale,
  CheckCircle2,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const reasons = [
  {
    icon: CalendarCheck,
    title: "Collection on your terms",
    text: "Plan a pickup around an available service area and preferred time.",
  },
  {
    icon: Scale,
    title: "Clear, weight-based fees",
    text: "See estimated costs and understand how actual collection weights determine your final fee.",
  },
  {
    icon: ShieldCheck,
    title: "Accountable handling",
    text: "Follow request status from approval through collection, payment and processing.",
  },
]

export function WhyChooseUs() {
  return (
    <section className="section-spacing" aria-labelledby="why-choose-us-heading">
      <div className="page-container grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-center">
        <div>
          <p className="mb-2 text-label tracking-widest text-primary uppercase">
            Why Smart Waste
          </p>
          <h2 id="why-choose-us-heading" className="text-3xl sm:text-4xl">
            Less guesswork.
            <br />
            More responsible choices.
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            We are building a collection service that puts clarity, convenience
            and responsible handling at the centre of every request.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {reasons.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-xl border bg-card p-5 sm:max-md:px-4 lg:max-xl:px-4"
            >
              <span className="mb-4 grid size-12 place-items-center rounded-xl bg-secondary text-primary">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg sm:min-h-[2lh]">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Impact() {
  return (
    <section className="section-spacing">
      <div className="page-container grid items-center gap-9 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[2rem] bg-secondary">
          <Image
            src="/illustrations/community-gardens.svg"
            width={640}
            height={430}
            alt="A green neighbourhood with homes, gardens, trees and a winding path."
            unoptimized
            className="h-auto w-full"
          />
        </div>
        <div>
          <p className="mb-2 text-label tracking-widest text-primary uppercase">
            Environmental impact
          </p>
          <h2 className="text-3xl sm:text-4xl">
            Small actions make healthier neighbourhoods.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Keeping recyclable materials separate can help preserve resources
            and keep unnecessary waste away from disposal sites. Every household
            can contribute by sorting carefully.
          </p>
          <ul className="mt-6 grid gap-3">
            {[
              "Keep useful materials in circulation",
              "Reduce mixed waste through better separation",
              "Make responsible processing visible over time",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckCircle2
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-primary"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/about"
            className={cn(buttonVariants({ variant: "outline" }), "mt-7")}
          >
            Our mission <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function ServiceAreas() {
  return (
    <section
      id="service-areas"
      aria-labelledby="service-areas-heading"
      className="section-spacing bg-background"
    >
      <div className="page-container">
        <header className="mb-8 grid gap-4 sm:mb-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:gap-10">
          <div>
            <p className="mb-3 text-label tracking-widest text-primary uppercase">
              Service areas
            </p>
            <h2
              id="service-areas-heading"
              className="max-w-xl text-3xl text-pretty sm:text-4xl lg:text-5xl"
            >
              Waste collection, closer to home.
            </h2>
          </div>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            Cleaner neighbourhoods start with convenient local collection. We
            are planning pickups around confirmed service areas in Bangladesh.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-stretch">
          <article className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl bg-forest p-6 text-warm-white sm:p-8 lg:order-2 lg:p-9">
            <Leaf
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-12 -z-10 size-56 -rotate-12 text-light-green/15"
              strokeWidth={0.8}
            />
            <div className="mb-6 flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lime text-ink">
                <MapPin aria-hidden="true" className="size-6" />
              </span>
              <p className="text-sm leading-snug font-bold text-mint">
                Coverage updates pending
              </p>
            </div>
            <p className="mb-2 text-sm font-semibold text-mint">
              Planned coverage
            </p>
            <h3 className="text-3xl sm:text-4xl">Bangladesh</h3>
            <p className="mt-4 max-w-sm leading-relaxed text-mint">
              Verified service areas and collection schedules will appear here
              once they are published. Until then, explore how to prepare for
              your first pickup.
            </p>
            <div className="mt-auto pt-8">
              <Link
                href="/services#pickup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group h-auto min-h-12 max-w-full bg-warm-white px-4 py-3 text-center text-sm whitespace-normal text-forest hover:bg-lime hover:text-ink focus-visible:outline-lime sm:px-6 sm:text-base"
                )}
              >
                View collection journey
                <ArrowRight
                  aria-hidden="true"
                  className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1"
                />
              </Link>
            </div>
          </article>

          <figure className="group flex min-w-0 flex-col rounded-2xl border bg-card p-3 sm:p-4 lg:order-1">
            <div className="relative aspect-[26/15] flex-1 overflow-hidden rounded-xl bg-mint">
              <Image
                src="/illustrations/collection-neighbourhood.svg"
                fill
                sizes="(min-width: 1280px) 660px, (min-width: 1024px) 55vw, 100vw"
                alt="Illustrative neighbourhood route connecting homes and a location marker."
                unoptimized
                className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]"
              />
            </div>
            <figcaption className="flex items-center gap-2 px-2 pt-4 pb-1 text-sm font-medium text-muted-foreground sm:px-3 sm:pb-2">
              <Leaf aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Illustrative neighbourhood collection route
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export function FinalCTA() {
  return (
    <section className="bg-background py-12 sm:py-16">
      <div className="page-container">
        <div className="relative isolate overflow-hidden rounded-3xl bg-forest px-6 py-10 text-warm-white sm:px-12 sm:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -bottom-16 hidden size-72 rotate-12 text-light-green/30 sm:block"
          >
            <Leaf className="size-full" strokeWidth={1} />
          </div>
          <div className="relative max-w-2xl">
            <h2 className="text-3xl text-warm-white sm:text-4xl">
              Make your next collection a greener one.
            </h2>
            <p className="mt-3 max-w-lg text-mint">
              Start by exploring the materials you can separate at home. Get
              ready to request a pickup when booking opens.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/register?intent=pickup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-lime text-ink hover:bg-mint focus-visible:outline-lime"
                )}
              >
                Request a pickup <ArrowRight aria-hidden="true" />
              </Link>
              <Link
                href="/waste-categories"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-mint bg-transparent text-warm-white hover:bg-mint hover:text-ink focus-visible:outline-lime"
                )}
              >
                Explore categories
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
