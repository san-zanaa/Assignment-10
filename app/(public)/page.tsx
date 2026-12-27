import type { Metadata } from "next"
import { Hero } from "@/components/marketing/hero"
import { CategorySection } from "@/components/marketing/category-section"
import {
  WhyChooseUs,
  Impact,
  ServiceAreas,
} from "@/components/marketing/story-sections"
import { Workflow } from "@/components/marketing/workflow"
import { FAQ } from "@/components/marketing/faq"

export const metadata: Metadata = {
  title: "EcoCycle | Smart Waste Collection & Recycling",
  description:
    "Request reliable waste collection, track pickups, and support responsible recycling with EcoCycle.",
  alternates: { canonical: "/" },
}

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
    </>
  )
}
