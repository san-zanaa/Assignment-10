import type { Metadata } from "next"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import {
  PageIntro,
  SectionHeading,
} from "@/components/marketing/section-heading"
import { CategorySection } from "@/components/marketing/category-section"
import { Workflow } from "@/components/marketing/workflow"
import { ServiceAreas } from "@/components/marketing/story-sections"
import { FAQ } from "@/components/marketing/faq"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"

export const metadata: Metadata = {
  title: "Collection services | EcoCycle",
  description: "Explore EcoCycle's doorstep pickup and responsible recycling process.",
  alternates: { canonical: "/services" },
}

export default function ServicesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Our services"
        title="Responsible collection, one material at a time."
        description="Explore the planned doorstep pickup and recycling journey for household and business waste. Collection depends on confirmed categories and service areas."
      />
      <section id="pickup" className="section-spacing">
        <div className="page-container grid items-start gap-8 lg:grid-cols-2">
          <SectionHeading
            title="Doorstep waste collection"
            description="A scheduled request connects you with a collection operator. Choose your materials and prepare your estimated weights, pickup location and preferred date."
            className="mb-0 sm:mb-0"
          />
          <div data-reveal="" className="floating-card rounded-2xl border bg-card p-6 sm:p-8">
            <h3>Before a pickup</h3>
            <ul className="mt-4 grid gap-3 text-muted-foreground">
              {[
                "Sort materials by category.",
                "Estimate the weight of each category.",
                "Confirm that your address is within an active area.",
                "Keep waste ready for the operator to weigh.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-primary"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <UniversalPickupRequestTrigger className="mt-6">
              Request a pickup <ArrowRight aria-hidden="true" />
            </UniversalPickupRequestTrigger>
          </div>
        </div>
      </section>
      <CategorySection
        title="Collection by waste category"
        description="Explore the materials in the catalogue and learn how to prepare them."
      />
      <Workflow />
      <ServiceAreas />
      <FAQ />
    </>
  )
}
