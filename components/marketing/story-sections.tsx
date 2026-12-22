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
import { SectionHeading } from "./section-heading"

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
    <section id="service-areas" className="bg-card section-spacing">
      <div className="page-container">
        <SectionHeading
          eyebrow="Service areas"
          title="A neighbourhood-first approach"
          description="Collection will be organised around confirmed service areas in Bangladesh."
        />
        <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border bg-background p-5 sm:p-8 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <span className="mb-4 inline-flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm font-bold text-secondary-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              Coverage updates pending
            </span>
            <h3 className="text-2xl">
              Check availability before planning a pickup.
            </h3>
            <p className="mt-3 max-w-lg text-muted-foreground">
              Verified service areas and collection schedules will appear here
              once they are published. Until then, learn which materials you can
              prepare and how the collection process is designed to work.
            </p>
            <Link
              href="/services#pickup"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-6 h-auto min-h-11 max-w-full py-2 text-center whitespace-normal"
              )}
            >
              View collection journey <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Image
            src="/illustrations/collection-neighbourhood.svg"
            width={520}
            height={300}
            alt="Illustrative neighbourhood route connecting homes and a location marker."
            unoptimized
            className="h-auto w-full rounded-xl"
          />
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
