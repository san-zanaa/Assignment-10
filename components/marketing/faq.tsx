"use client"

import Image from "next/image"
import { useId } from "react"
import { Accordion } from "@base-ui/react/accordion"
import { ChevronDown } from "lucide-react"

const faqs = [
  {
    question: "What kinds of waste can I prepare?",
    answer:
      "The preview catalogue includes paper, plastic, glass, metal, organic waste and small electronics. Accepted materials will be confirmed when collection services are available.",
  },
  {
    question: "How will collection fees be calculated?",
    answer:
      "Your estimated fee will use the estimated weight and saved price of each selected category. The final fee will use the actual weight recorded by the operator and the same saved category prices.",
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
      "After payment is verified, the operator records the recyclable and non-recyclable weight for each material. The request is complete once all categories are processed.",
  },
]

export function FAQ() {
  const panelIdPrefix = useId()

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="section-spacing bg-secondary/60"
    >
      <div className="page-container grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-14">
        <header className="max-w-xl">
          <p className="mb-3 text-label tracking-widest text-primary uppercase">
            Frequently asked questions
          </p>
          <h2
            id="faq-heading"
            className="text-3xl text-balance sm:text-4xl lg:text-5xl"
          >
            Your questions, answered.
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted-foreground sm:text-lg">
            Learn what to expect from pickup requests, collection fees and
            responsible recycling with EcoCycle.
          </p>
          <Image
            src="/illustrations/faq-conversation.svg"
            alt=""
            width={420}
            height={260}
            unoptimized
            className="mt-8 hidden h-auto w-full max-w-96 lg:block"
          />
        </header>

        <Accordion.Root
          multiple
          keepMounted
          defaultValue={[faqs[0].question]}
          className="grid min-w-0 gap-3"
        >
          {faqs.map(({ question, answer }, index) => (
            <Accordion.Item
              key={question}
              value={question}
              className="min-w-0 rounded-xl border bg-card transition-colors duration-200 data-[open]:border-primary/45"
            >
              <Accordion.Header className="text-base sm:text-lg">
                <Accordion.Trigger
                  aria-controls={`${panelIdPrefix}-${index}`}
                  className="group flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-4 text-left leading-snug font-bold transition-colors hover:text-primary focus-visible:outline-offset-2 sm:gap-4 sm:px-6 sm:py-5"
                >
                  <span className="min-w-0">{question}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary transition-colors group-data-[panel-open]:bg-primary group-data-[panel-open]:text-primary-foreground sm:size-10">
                    <ChevronDown
                      aria-hidden="true"
                      className="size-5 group-data-[panel-open]:rotate-180 motion-safe:transition-transform motion-safe:duration-300"
                    />
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel
                id={`${panelIdPrefix}-${index}`}
                className="h-[var(--accordion-panel-height)] overflow-hidden data-[ending-style]:h-0 data-[ending-style]:opacity-0 data-[starting-style]:h-0 data-[starting-style]:opacity-0 motion-safe:transition-[height,opacity] motion-safe:duration-300 motion-safe:ease-in-out"
              >
                <div className="px-4 pb-5 sm:px-6 sm:pb-6">
                  <p className="border-t border-border/80 pt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {answer}
                  </p>
                </div>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  )
}
