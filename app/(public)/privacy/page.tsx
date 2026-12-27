import type { Metadata } from "next"
import { PageIntro } from "@/components/marketing/section-heading"

export const metadata: Metadata = {
  title: "Privacy information | EcoCycle",
  description: "Read EcoCycle's current public website privacy information.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        title="Privacy information"
        description="Information about the current public website. A full privacy policy will be published before account registration and collection booking launch."
      />
      <section className="page-container py-12">
        <div data-reveal="" className="max-w-3xl space-y-6">
          <div>
            <h2>Public website</h2>
            <p className="mt-3 text-muted-foreground">
              The public marketing pages provide information about the planned
              collection service and preview materials catalogue. They do not
              provide a customer registration or pickup submission form.
            </p>
          </div>
          <div>
            <h2>Account and pickup information</h2>
            <p className="mt-3 text-muted-foreground">
              The planned service will need customer contact, pickup and payment
              information to fulfil collection requests. The applicable
              data-handling policy and contact details will be published before
              these features are available.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
