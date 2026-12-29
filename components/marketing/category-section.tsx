import Image from "next/image"
import { DemoBadge } from "@/components/ui/demo-badge"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { buttonVariants } from "@/components/ui/button"
import { getPublicCategories } from "@/lib/public-categories"
import { cn } from "@/lib/utils"
import { SectionHeading } from "./section-heading"
import { RetryCategories } from "./retry-categories"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"

const categoryGrid = "grid gap-4 sm:gap-5 lg:grid-cols-3 lg:gap-6"
const priceFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})

function CategorySkeleton({ compact }: { compact: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading waste categories"
      className={cn(
        categoryGrid,
        compact ? "min-[480px]:grid-cols-2" : "sm:grid-cols-2"
      )}
    >
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="space-y-4 p-3 sm:p-4">
          <Skeleton className="aspect-[5/3] w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </Card>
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
  const visibleCategories = compact
    ? catalog.categories.slice(0, 6)
    : catalog.categories
  return (
    <>
      <div
        className={cn(
          categoryGrid,
          compact ? "min-[480px]:grid-cols-2" : "sm:grid-cols-2"
        )}
      >
        {visibleCategories.map((category) => (
          <Card
            key={category.slug}
            data-reveal=""
            className="floating-card group min-w-0 border-border/80 hover:border-primary focus-within:border-primary"
          >
            <Link
              href={"/waste-categories/" + category.slug}
              className="flex h-full flex-col rounded-xl p-2.5 focus-visible:outline-offset-2 sm:p-4"
            >
              <div className="grid aspect-[5/3] place-items-center overflow-hidden rounded-lg bg-secondary/75 px-2 sm:px-5">
                <Image
                  src={category.illustration}
                  width={240}
                  height={155}
                  alt=""
                  className="h-full w-full max-w-60 object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                  unoptimized
                />
              </div>
              <div className="flex flex-1 flex-col px-1 pt-4 pb-1 sm:px-1.5">
                <h3 className="text-base leading-snug font-extrabold sm:text-xl">
                  {category.name}
                  <DemoBadge record={category} />
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {category.summary}
                </p>
                {!compact && category.examples.length > 0 && (
                  <p className="mt-2 text-caption">
                    {category.examples.join(" · ")}
                  </p>
                )}
                {category.pricePerKg !== undefined && (
                  <p className="mt-3 text-sm font-bold text-primary">
                    {priceFormatter.format(category.pricePerKg)} / kg
                  </p>
                )}
                <div className="mt-auto pt-4">
                  <span className="flex min-h-10 items-center justify-between gap-2 border-t border-border/80 pt-3 text-sm font-bold text-primary sm:text-base">
                    View details
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 sm:size-5"
                    />
                  </span>
                </div>
              </div>
            </Link>
          </Card>
        ))}
      </div>
      {visibleCategories.some((category) => category.isDemo) && (
        <p className="mt-5 max-w-3xl text-caption sm:mt-6">
          Demo prices illustrate sample pickups. Your booking form shows the
          categories and rates available to your account.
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
    <section id="categories" className="section-spacing bg-background">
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
        <Suspense fallback={<CategorySkeleton compact={compact} />}>
          <CategoryList compact={compact} />
        </Suspense>
        <div className="mt-7 flex justify-center sm:mt-9">
          <UniversalPickupRequestTrigger size="lg">
            Request a pickup
          </UniversalPickupRequestTrigger>
        </div>
      </div>
    </section>
  )
}
