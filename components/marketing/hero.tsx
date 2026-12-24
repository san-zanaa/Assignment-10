import Link from "next/link"
import { ArrowRight, Sprout } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { HeroScene } from "./hero-scene"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"

export function Hero() {
  return (
    <section className="hero-banner relative isolate overflow-hidden bg-cream text-ink">
      <HeroScene />
      <div className="relative z-10 page-container">
        <div className="hero-banner-copy hero-entrance min-w-0">
          <p className="mb-5 inline-flex items-center gap-2 text-label text-forest">
            <Sprout className="size-5" aria-hidden="true" />
            EcoCycle · Smart waste collection & recycling
          </p>
          <h1 className="hero-banner-title">
            A cleaner home.
            <span className="block text-forest">A greener Bangladesh.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink sm:text-lg">
            Give everyday waste a better destination. Discover an easier way to
            sort your materials, arrange collection and follow their journey to
            recycling.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 max-[420px]:grid max-[420px]:grid-cols-1">
            <UniversalPickupRequestTrigger
              size="lg"
              className={cn(
                "gap-2 bg-forest text-warm-white hover:bg-forest/90 focus-visible:outline-forest"
              )}
            >
              Request a pickup <ArrowRight aria-hidden="true" />
            </UniversalPickupRequestTrigger>
            <Link
              href="/services"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-forest bg-warm-white text-forest hover:bg-mint hover:text-forest focus-visible:outline-forest"
              )}
            >
              Explore services
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
