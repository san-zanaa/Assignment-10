import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react"
import { getPublicCategory } from "@/lib/public-categories"
import { DemoBadge } from "@/components/ui/demo-badge"
import { buttonVariants } from "@/components/ui/button"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"
import { PublicShell } from "@/components/layout/public-shell"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = await getPublicCategory(slug)
  return {
    title: category
      ? category.name + " | EcoCycle"
      : "Waste category | EcoCycle",
    ...(category
      ? {
          description: category.summary,
          alternates: { canonical: `/waste-categories/${slug}` },
        }
      : {}),
  }
}

export default async function CategoryDetailPage({ params }: Props) {
  // Resolve the slug before any loading boundary streams a successful response.
  const { slug } = await params
  const category = await getPublicCategory(slug)
  if (!category) notFound()
  return (
    <PublicShell>
      <section className="section-spacing">
        <div className="page-container">
          <Link
            href="/waste-categories"
            className={buttonVariants({ variant: "ghost" })}
          >
            <ArrowLeft aria-hidden="true" /> All categories
          </Link>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
            <div
              data-reveal=""
              className="floating-card rounded-2xl bg-secondary p-4 sm:rounded-3xl sm:p-8"
            >
              <Image
                src={category.illustration}
                width={480}
                height={310}
                alt=""
                unoptimized
                className="mx-auto h-auto w-full max-w-lg"
              />
            </div>
            <div data-reveal="" className="min-w-0">
              <h1 className="text-display">
                {category.name}
                <DemoBadge record={category} />
              </h1>
              <p className="mt-3 text-lg text-muted-foreground">
                {category.summary}
              </p>
              {category.examples.length > 0 && (
                <>
                  <h2 className="mt-7 text-xl">Example materials</h2>
                  <ul className="mt-3 grid gap-2">
                    {category.examples.map((item) => (
                      <li key={item} className="flex items-center gap-3">
                        <CheckCircle2
                          aria-hidden="true"
                          className="size-5 shrink-0 text-primary"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h2 className="mt-7 text-xl">Preparing this material</h2>
              <p className="mt-3 text-muted-foreground">
                {category.preparation}
              </p>
              {category.isDemo && (
                <p className="mt-5 text-caption">
                  This sample category is available for demo pickups.
                </p>
              )}
              <UniversalPickupRequestTrigger className="mt-6">
                Request a pickup <ArrowRight aria-hidden="true" />
              </UniversalPickupRequestTrigger>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
