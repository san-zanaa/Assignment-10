import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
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
        <div data-reveal="">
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
        <div className="grid gap-4 md:grid-cols-3">
          {reasons.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              data-reveal=""
              className="floating-card rounded-2xl border bg-card p-5 lg:max-xl:px-4"
            >
              <span className="mb-4 grid size-12 place-items-center rounded-xl bg-secondary text-primary">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg md:min-h-[2lh]">{title}</h3>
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
    <section className="section-spacing bg-card">
      <div className="page-container grid items-center gap-9 lg:grid-cols-2">
        <div data-reveal="" className="floating-card overflow-hidden rounded-2xl bg-secondary sm:rounded-[2rem]">
          <Image
            src="/illustrations/community-gardens.svg"
            width={640}
            height={430}
            alt="A green neighbourhood with homes, gardens, trees and a winding path."
            unoptimized
            className="h-auto w-full"
          />
        </div>
        <div data-reveal="">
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
      className="section-spacing bg-card"
    >
      <div className="page-container">
        <header data-reveal="" className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
          <p className="mb-3 text-label tracking-widest text-primary uppercase">
            Service areas
          </p>
          <h2
            id="service-areas-heading"
            className="text-3xl text-balance sm:text-4xl lg:text-5xl"
          >
            A greener neighbourhood starts here.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Collection will be organised around confirmed service areas in
            Bangladesh. Discover how a local pickup will work.
          </p>
        </header>

        <div data-reveal="" className="overflow-hidden rounded-2xl border bg-background shadow-sm sm:rounded-3xl">
          <figure className="group relative aspect-[16/10] overflow-hidden bg-mint md:aspect-[20/7]">
            <Image
              src="/illustrations/service-areas-landscape.svg"
              fill
              sizes="(min-width: 1280px) 1184px, 100vw"
              alt="Illustration of a collection truck following a winding route past homes and trees."
              unoptimized
              className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.015]"
            />
            <figcaption className="absolute bottom-3 left-3 max-w-[calc(100%_-_1.5rem)] rounded-md bg-warm-white px-3 py-2 text-xs font-semibold text-ink max-[360px]:bottom-2 max-[360px]:left-2 max-[360px]:px-2 max-[360px]:py-1 max-[360px]:text-[11px] sm:bottom-5 sm:left-5">
              Illustrative collection route
            </figcaption>
          </figure>

          <article className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-7 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_auto] lg:gap-8 lg:p-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary sm:size-14">
                <MapPin aria-hidden="true" className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">
                  Planned coverage
                </p>
                <h3 className="mt-1 text-xl sm:text-2xl">Bangladesh</h3>
              </div>
            </div>
            <div className="min-w-0 border-t pt-4 sm:col-start-1 sm:row-start-2 sm:border-0 sm:pt-0 lg:col-start-2 lg:row-start-1 lg:border-l lg:pl-6">
              <p className="text-sm font-bold text-primary">
                Coverage updates pending
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Verified service areas and collection schedules will appear here
                once published.
              </p>
            </div>
            <Link
              href="/services#pickup"
              className={cn(
                buttonVariants({ size: "lg" }),
                "group h-auto min-h-12 max-w-full justify-self-start px-4 py-3 text-center text-sm whitespace-normal sm:col-start-2 sm:row-span-2 sm:row-start-1 lg:col-start-3 lg:row-span-1"
              )}
            >
              View collection journey
              <ArrowRight
                aria-hidden="true"
                className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1"
              />
            </Link>
          </article>
        </div>
      </div>
    </section>
  )
}
