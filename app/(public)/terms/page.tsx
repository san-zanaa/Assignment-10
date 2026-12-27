import type { Metadata } from "next"
import { PageIntro } from "@/components/marketing/section-heading"

export const metadata: Metadata = {
  title: "Service information | EcoCycle",
  description: "Read the current EcoCycle service preview information.",
  alternates: { canonical: "/terms" },
}

export default function TermsPage() {
  return (
    <>
      <PageIntro
        title="Service information"
        description="The website is currently a public preview. Full service terms will be published before collection booking and payment become available."
      />
      <section className="page-container py-12">
        <div data-reveal="" className="max-w-3xl space-y-6">
          <div>
            <h2>Collection availability</h2>
            <p className="mt-3 text-muted-foreground">
              The category catalogue and workflow illustrate the intended
              service. Accepted materials, actual category prices and service
              areas must be confirmed when the service opens.
            </p>
          </div>
          <div>
            <h2>Requests and payments</h2>
            <p className="mt-3 text-muted-foreground">
              Pickup requests and payments are not available on the public
              preview. Information about approval, scheduling, cancellation,
              weighing and payment will be supplied with the operational
              service.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
