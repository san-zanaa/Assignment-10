import { Hero } from "@/components/marketing/hero"
import { CategorySection } from "@/components/marketing/category-section"
import {
  WhyChooseUs,
  Impact,
  ServiceAreas,
  FinalCTA,
} from "@/components/marketing/story-sections"
import { Workflow } from "@/components/marketing/workflow"
import { FAQ } from "@/components/marketing/faq"

export default function Page() {
  return (
    <>
      <Hero />
      <CategorySection compact />
      <WhyChooseUs />
      <Workflow />
      <Impact />
      <ServiceAreas />
      <FAQ />
      <FinalCTA />
    </>
  )
}
