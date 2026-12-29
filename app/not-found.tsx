import type { Metadata } from "next"
import Link from "next/link"
import { Home, Recycle } from "lucide-react"
import { EcoRouteScene } from "@/components/illustrations/eco-route-scene"
import { PublicShell } from "@/components/layout/public-shell"
import { NotFoundGoBack } from "@/components/layout/not-found-actions"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  robots: { index: false },
  title: "404 | Page Not Found — EcoCycle",
  description:
    "Looks like you've wandered off the recycling route. Let's help you find your way back to a greener place.",
}

export default function NotFound() {
  return (
    <PublicShell>
      <section className="page-container relative overflow-hidden py-14 sm:py-20">
        {/* Flat decorative shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-24 size-72 rounded-full bg-mint/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 bottom-10 size-80 rounded-full bg-mint/50"
        />

        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center text-center">
          <p
            className="eco-enter inline-flex items-center gap-2 rounded-full border border-forest/10 bg-mint px-4 py-1.5 text-xs font-bold tracking-[0.14em] text-forest uppercase"
          >
            <Recycle aria-hidden="true" className="size-4" />
            Error 404 · Page not found
          </p>

          <p
            aria-hidden="true"
            className="eco-enter relative mt-6 leading-none font-extrabold tracking-tight text-primary"
            style={{ animationDelay: "80ms" }}
          >
            <span className="text-[clamp(5rem,15vw,9.5rem)]">
              4<span className="text-[var(--green)]">0</span>4
            </span>
            <span className="absolute -top-2 right-[24%] grid size-10 place-items-center rounded-full bg-yellow text-forest shadow-[0_10px_24px_-12px_rgba(20,91,54,0.55)] sm:size-12">
              <Recycle aria-hidden="true" className="size-5 sm:size-6" />
            </span>
          </p>

          <div
            className="eco-enter mt-8 w-full overflow-hidden rounded-[2rem] border border-forest/10 bg-cream shadow-[0_28px_64px_-36px_rgba(20,91,54,0.4)]"
            style={{ animationDelay: "160ms" }}
          >
            <EcoRouteScene variant="not-found" />
          </div>

          <div className="eco-enter" style={{ animationDelay: "240ms" }}>
            <h1 className="mt-10 text-3xl sm:text-4xl">
              Oops! This Path Doesn&apos;t Exist.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Looks like you&apos;ve wandered off the recycling route. Let&apos;s
              help you find your way back to a greener place.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "font-bold transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                )}
              >
                <Home aria-hidden="true" />
                Back to Home
              </Link>
              <NotFoundGoBack />
            </div>

            <p className="mt-7 text-sm text-muted-foreground">
              Or explore{" "}
              <Link
                href="/services"
                className="font-bold text-primary underline-offset-4 transition-colors hover:text-[var(--green)] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                our services
              </Link>{" "}
              ·{" "}
              <Link
                href="/waste-categories"
                className="font-bold text-primary underline-offset-4 transition-colors hover:text-[var(--green)] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                waste categories
              </Link>
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
