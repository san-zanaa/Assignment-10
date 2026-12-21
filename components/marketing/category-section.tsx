import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowUpRight, ArrowRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { buttonVariants } from "@/components/ui/button"
import { getPublicCategories } from "@/lib/public-categories"
import { SectionHeading } from "./section-heading"
import { RetryCategories } from "./retry-categories"

function CategorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading waste categories"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-52" />
      ))}
    </div>
  )
}

async function CategoryList({ compact }: { compact: boolean }) {
  const catalog = await getPublicCategories().catch(() => null)
  if (!catalog)
    return (
      <ErrorState
        title="Categories are temporarily unavailable"
        description="Please try again in a moment."
        action={<RetryCategories />}
      />
    )
  if (!catalog.categories.length)
    return (
      <EmptyState
        title="No active waste categories"
        description="Check back when collection categories are published."
      />
    )
  return (
    <>
      <div
        className={
          compact
            ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {catalog.categories.map((category) => (
          <Card
            key={category.slug}
            className="group relative overflow-hidden transition-colors hover:border-primary"
          >
            <Link
              href={"/waste-categories/" + category.slug}
              className="flex h-full flex-col rounded-xl focus-visible:outline-offset-[-3px]"
            >
              <div className="bg-secondary/70 px-3 pt-4">
                <Image
                  src={category.illustration}
                  width={240}
                  height={155}
                  alt=""
                  className="mx-auto h-auto w-full max-w-56 motion-safe:transition-transform motion-safe:group-hover:scale-105"
                  unoptimized
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                <h3 className="flex items-start justify-between gap-1 text-base font-extrabold">
                  {category.name}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                </h3>
                <p className="text-sm text-muted-foreground">
                  {category.summary}
                </p>
                {!compact && (
                  <p className="mt-1 text-caption">
                    {category.examples.join(" · ")}
                  </p>
                )}
              </div>
            </Link>
          </Card>
        ))}
      </div>
      {catalog.source === "preview" && (
        <p className="mt-4 text-caption">
          Illustrative category catalogue. Accepted materials and collection
          availability will be confirmed when the service launches.
        </p>
      )}
    </>
  )
}

export function CategorySection({
  compact = false,
  title = "What can you recycle?",
  description = "Start by separating everyday materials into the right category.",
}: {
  compact?: boolean
  title?: string
  description?: string
}) {
  return (
    <section id="categories" className="bg-card section-spacing">
      <div className="page-container">
        <SectionHeading
          title={title}
          description={description}
          eyebrow="Waste categories"
        >
          {compact && (
            <Link
              href="/waste-categories"
              className={buttonVariants({ variant: "outline" })}
            >
              All categories <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </SectionHeading>
        <Suspense fallback={<CategorySkeleton />}>
          <CategoryList compact={compact} />
        </Suspense>
      </div>
    </section>
  )
}
