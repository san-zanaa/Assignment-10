import Link from "next/link"
import { ArrowRight, Leaf } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"

export function AccountAvailability({
  registration = false,
}: {
  registration?: boolean
}) {
  return (
    <section className="page-container py-20 sm:py-28">
      <div className="mx-auto max-w-xl rounded-3xl border bg-card p-8 text-center sm:p-12">
        <span className="mx-auto mb-5 grid size-14 place-items-center rounded-xl bg-secondary text-primary">
          <Leaf aria-hidden="true" className="size-7" />
        </span>
        <h1>{registration ? "Registration opens soon" : "Login opens soon"}</h1>
        <p className="mt-4 text-muted-foreground">
          Customer accounts and online pickup booking are being prepared. In the
          meantime, explore the collection process and learn how to sort your
          materials.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/services" className={buttonVariants()}>
            Explore services <ArrowRight aria-hidden="true" />
          </Link>
          <Link
            href="/waste-categories"
            className={buttonVariants({ variant: "outline" })}
          >
            Waste categories
          </Link>
        </div>
      </div>
    </section>
  )
}
