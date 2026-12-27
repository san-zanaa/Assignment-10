import type { Metadata } from "next"
import { PageIntro } from "@/components/marketing/section-heading"
import { CategorySection } from "@/components/marketing/category-section"

export const metadata: Metadata = {
  title: "Waste categories | EcoCycle",
  description: "Explore materials and learn how to prepare them for responsible waste collection.",
  alternates: { canonical: "/waste-categories" },
}

export default function WasteCategoriesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Waste categories"
        title="Sort it right. Give it a second life."
        description="Learn which everyday materials can be separated, what belongs in each category and how to prepare waste before collection."
      />
      <CategorySection
        title="Explore waste materials"
        description="Select a category to view example materials and preparation guidance."
      />
    </>
  )
}
