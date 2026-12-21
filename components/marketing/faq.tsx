import { ChevronDown } from "lucide-react"
import { SectionHeading } from "./section-heading"

const faqs = [
  {
    question: "What kinds of waste can I prepare?",
    answer:
      "The preview catalogue includes paper, plastic, glass, metal, organic waste and small electronics. Accepted materials will be confirmed when collection services are available.",
  },
  {
    question: "How will collection fees be calculated?",
    answer:
      "The estimated fee will be based on the estimated weight and the category price saved when you request a pickup. The final fee will use the actual weight recorded by the operator.",
  },
  {
    question: "How will I know if my area is covered?",
    answer:
      "The pickup request will allow you to select from active service areas. Verified coverage has not been published yet.",
  },
  {
    question: "Can I request a pickup now?",
    answer:
      "Online booking is being prepared. You can explore the planned collection process and prepare your materials on this website today.",
  },
  {
    question: "What happens after collection?",
    answer:
      "After the final fee is paid, the operator records the recovered and non-recyclable weight for each material. The request is complete once all categories are processed.",
  },
]

export function FAQ() {
  return (
    <section id="faq" className="section-spacing">
      <div className="page-container grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <SectionHeading
          title="A few things you might be wondering"
          eyebrow="Frequently asked questions"
          description="Learn what to expect from the Smart Waste collection journey."
          className="mb-0 sm:mb-0"
        />
        <div className="grid gap-3">
          {faqs.map(({ question, answer }) => (
            <details key={question} className="group rounded-xl border bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-base font-bold [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-primary group-open:rotate-180 motion-safe:transition-transform"
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
