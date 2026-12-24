import Image from "next/image"
import { SectionHeading } from "./section-heading"
import { UniversalPickupRequestTrigger } from "@/components/pickup/universal-pickup-request"

const steps = [
  {
    illustration: "sort",
    title: "Choose your materials",
    description:
      "Separate waste, select categories and estimate the weight of each.",
  },
  {
    illustration: "schedule",
    title: "Request a pickup",
    description:
      "Provide your address, active service area and preferred pickup date and time for approval and scheduling.",
  },
  {
    illustration: "weigh",
    title: "Collect and weigh",
    description:
      "An assigned operator records the actual weight of each category. The final fee uses those weights and saved category prices.",
  },
  {
    illustration: "recover",
    title: "Pay and recover",
    description:
      "Pay the final fee. After payment is verified, view recyclable and non-recyclable weights as each category is processed.",
  },
]

export function Workflow() {
  return (
    <section id="how-it-works" className="bg-secondary section-spacing">
      <div className="page-container">
        <SectionHeading
          eyebrow="How it works"
          title="From your doorstep to recovery"
          description="A straightforward collection journey, designed around clear steps."
        />
        <ol className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-0">
          {steps.map(({ illustration, title, description }, index) => (
            <li
              key={title}
              data-reveal=""
              className="floating-card relative min-w-0 rounded-2xl border border-border/70 bg-card p-5 lg:row-span-4 lg:grid lg:grid-rows-subgrid"
            >
              <Image
                src={"/illustrations/step-" + illustration + ".svg"}
                width={240}
                height={155}
                alt=""
                unoptimized
                className="mx-auto mb-3 h-auto w-full max-w-52"
              />
              <div className="mb-3 flex items-center gap-3">
                <span className="text-2xl font-extrabold text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {index < steps.length - 1 && (
                  <span
                    className="hidden h-px flex-1 bg-primary/30 lg:block"
                    aria-hidden="true"
                  />
                )}
              </div>
              <h3 className="text-xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex justify-center">
          <UniversalPickupRequestTrigger size="lg">
            Request a pickup
          </UniversalPickupRequestTrigger>
        </div>
      </div>
    </section>
  )
}
