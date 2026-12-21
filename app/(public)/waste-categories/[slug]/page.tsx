import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react"
import { getPublicCategories, getPublicCategory } from "@/lib/public-categories"
import { buttonVariants } from "@/components/ui/button"
import { FinalCTA } from "@/components/marketing/story-sections"

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const catalog = await getPublicCategories()
  return catalog.categories.map((category) => ({ slug: category.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = await getPublicCategory(slug)
  return {
    title: category
      ? category.name + " | Smart Waste"
      : "Waste category | Smart Waste",
  }
}

export default async function CategoryDetailPage({ params }: Props) {
  const { slug } = await params
  const category = await getPublicCategory(slug)
  if (!category) notFound()
  return (
    <>
      <section className="section-spacing">
        <div className="page-container">
          <Link
            href="/waste-categories"
            className={buttonVariants({ variant: "ghost" })}
          >
            <ArrowLeft aria-hidden="true" /> All categories
          </Link>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
            <div className="rounded-3xl bg-secondary p-8">
              <Image
                src={category.illustration}
                width={480}
                height={310}
                alt=""
                unoptimized
                className="mx-auto h-auto w-full max-w-lg"
              />
            </div>
            <div>
              <h1 className="text-display">{category.name}</h1>
              <p className="mt-3 text-lg text-muted-foreground">
                {category.summary}
              </p>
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
              <h2 className="mt-7 text-xl">Preparing this material</h2>
              <p className="mt-3 text-muted-foreground">
                {category.preparation}
              </p>
              <p className="mt-5 text-caption">
                Preview guidance. Actual accepted materials and prices will be
                confirmed when collection is available.
              </p>
              <Link
                href={"/register?intent=pickup&category=" + category.slug}
                className={buttonVariants({ className: "mt-6" })}
              >
                Request a pickup <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <FinalCTA />
    </>
  )
}
