import Image from "next/image"
import { EcoRouteScene } from "@/components/illustrations/eco-route-scene"
import { cn } from "@/lib/utils"

/**
 * Premium EcoCycle route-loading experience.
 * Used by the dashboard, admin and operator loading boundaries (full screen)
 * and app/(public)/loading.tsx (embedded, keeps the public navbar stable).
 */
export function EcoLoadingScreen({ embedded = false }: { embedded?: boolean }) {
  return (
    <section
      aria-busy="true"
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-warm-white px-4 text-ink",
        embedded ? "min-h-[72svh] py-14" : "min-h-svh py-12"
      )}
    >
      {/* Flat decorative shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 size-80 rounded-full bg-mint/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -bottom-36 size-96 rounded-full bg-mint/60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-10 size-24 rounded-full bg-lime/40"
      />

      <div className="eco-enter relative mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        {/* Brand lockup */}
        <div className="flex items-center gap-3">
          <picture className="grid shrink-0 place-items-center overflow-hidden">
            <source
              media="(prefers-reduced-motion: reduce)"
              srcSet="/assets/logo-still.png"
            />
            <Image
              src="/assets/logo.gif"
              alt=""
              width={510}
              height={339}
              unoptimized
              loading="eager"
              className="h-14 w-auto max-w-none object-contain sm:h-16"
            />
          </picture>
          <span className="text-left leading-none">
            <span className="block text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">
              EcoCycle
            </span>
            <span className="mt-1.5 block text-[11px] font-bold tracking-[0.18em] text-leaf uppercase">
              Smart Waste Collection
            </span>
          </span>
        </div>

        {/* Route illustration */}
        <div className="mt-9 w-full overflow-hidden rounded-[1.75rem] border border-forest/10 bg-cream shadow-[0_24px_60px_-32px_rgba(20,91,54,0.35)]">
          <EcoRouteScene variant="loading" />
        </div>

        <p className="mt-8 text-xl font-extrabold tracking-tight text-forest sm:text-2xl">
          <span aria-hidden="true">
            Making the planet a little greener
            <span className="eco-dot">.</span>
            <span className="eco-dot" style={{ animationDelay: "0.2s" }}>
              .
            </span>
            <span className="eco-dot" style={{ animationDelay: "0.4s" }}>
              .
            </span>
          </span>
          <span className="sr-only">Making the planet a little greener...</span>
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#526456]">
          We&apos;re preparing your route — your page will be ready in just a
          moment.
        </p>

        {/* Minimal progress indicator */}
        <div
          aria-hidden="true"
          className="mt-7 h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-mint"
        >
          <span className="eco-progress-fill block h-full w-2/5 rounded-full bg-leaf" />
        </div>

        <p role="status" className="sr-only">
          Loading EcoCycle. Making the planet a little greener, please wait.
        </p>
      </div>
    </section>
  )
}
