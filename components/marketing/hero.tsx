import Link from "next/link"
import { ArrowRight, Sprout } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { HeroScene } from "./hero-scene"

export function Hero() {
  return (
    <section className="overflow-hidden bg-background">
      <div className="page-container grid items-center gap-9 py-10 sm:py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10 lg:py-20">
        <div className="min-w-0">
          <p className="mb-5 inline-flex items-center gap-2 text-label text-primary">
            <Sprout className="size-5" aria-hidden="true" />
            Smart waste collection & recycling
          </p>
          <h1 className="max-w-[13ch] text-display leading-[1.1]">
            A cleaner home.
            <span className="block text-primary">A greener Bangladesh.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
            Give everyday waste a better destination. Discover an easier way to
            sort your materials, arrange collection and follow their journey to
            recycling.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/register?intent=pickup"
              className={cn(buttonVariants({ size: "lg" }), "gap-2")}
            >
              Request a pickup <ArrowRight aria-hidden="true" />
            </Link>
            <Link
              href="/services"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Explore services
            </Link>
          </div>
        </div>
        <HeroScene />
      </div>
    </section>
  )
}
