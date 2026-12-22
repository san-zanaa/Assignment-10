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
      className="section-spacing bg-card"
    >
      <div className="page-container">
        <header className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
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

        <div className="overflow-hidden rounded-2xl border bg-background sm:rounded-3xl">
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
