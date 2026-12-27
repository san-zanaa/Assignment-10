import type { Metadata } from "next"
import {
  Impact,
  WhyChooseUs,
} from "@/components/marketing/story-sections"
import {
  PageIntro,
  SectionHeading,
} from "@/components/marketing/section-heading"
import { UsersRound, Recycle, ClipboardCheck } from "lucide-react"

export const metadata: Metadata = {
  title: "About EcoCycle",
  description: "Learn how EcoCycle connects customers, collection operators, and recycling workflows.",
  alternates: { canonical: "/about" },
}

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About Smart Waste"
        title="A better way to care for our shared environment."
        description="Smart Waste is being built to connect homes and businesses with a structured collection and recycling service, making every step easier to understand."
      />
      <Impact />
      <section className="bg-card section-spacing">
        <div className="page-container">
          <SectionHeading
            title="A collection journey built around people"
            description="Customers, collection operators and administrators each have a clear part in the process."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: UsersRound,
                title: "Households and businesses",
                text: "Separate materials, request collection, review costs and follow the outcome of each pickup.",
              },
              {
                icon: ClipboardCheck,
                title: "Collection operators",
                text: "Confirm assigned pickups, record measured weights and report material processing.",
              },
              {
                icon: Recycle,
                title: "Service administrators",
                text: "Manage categories, service areas, assignments and operational records.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                data-reveal=""
                className="floating-card rounded-2xl border bg-background p-6"
              >
                <Icon aria-hidden="true" className="mb-5 size-8 text-primary" />
                <h3>{title}</h3>
                <p className="mt-3 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <WhyChooseUs />
    </>
  )
}
