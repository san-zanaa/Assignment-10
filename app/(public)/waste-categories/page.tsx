import type { Metadata } from "next"
import { PageIntro } from "@/components/marketing/section-heading"
import { CategorySection } from "@/components/marketing/category-section"
import { FinalCTA } from "@/components/marketing/story-sections"

export const metadata: Metadata = { title: "Waste categories | Smart Waste" }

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
      <FinalCTA />
    </>
  )
}
