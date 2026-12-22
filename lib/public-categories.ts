export type WasteCategory = {
  slug: string
  name: string
  summary: string
  illustration: string
  pricePerKg?: number
  examples: readonly string[]
  preparation: string
  active: boolean
}

export type CategoryCatalog = {
  source: "preview" | "live"
  categories: readonly WasteCategory[]
}

// Phase 2 preview adapter. Replace with the active-category API once it exists.
const previewCategories: readonly WasteCategory[] = [
  {
    slug: "paper",
    name: "Paper & cardboard",
    summary: "Give everyday paper a new life.",
    illustration: "/illustrations/category-paper.svg",
    examples: ["Newspapers", "Office paper", "Cardboard boxes"],
    preparation:
      "Keep paper dry, flatten cardboard boxes and remove food residue.",
    active: true,
  },
  {
    slug: "plastic",
    name: "Plastic",
    summary: "Separate bottles and containers.",
    illustration: "/illustrations/category-plastic.svg",
    examples: ["Plastic bottles", "Rigid containers", "Clean packaging"],
    preparation:
      "Empty and rinse containers. Keep different types of plastic separate when possible.",
    active: true,
  },
  {
    slug: "glass",
    name: "Glass",
    summary: "Keep reusable materials in circulation.",
    illustration: "/illustrations/category-glass.svg",
    examples: ["Glass bottles", "Food jars", "Intact clear glass"],
    preparation:
      "Empty and rinse containers. Protect glass from breaking and keep damaged glass separate.",
    active: true,
  },
  {
    slug: "metal",
    name: "Metal",
    summary: "Recover cans and household scrap.",
    illustration: "/illustrations/category-metal.svg",
    examples: ["Aluminium cans", "Steel tins", "Small household metal items"],
    preparation: "Empty cans and keep sharp or hazardous items separate.",
    active: true,
  },
  {
    slug: "organic",
    name: "Organic",
    summary: "Turn separated food scraps into opportunity.",
    illustration: "/illustrations/category-organic.svg",
    examples: ["Fruit and vegetable scraps", "Tea leaves", "Plant trimmings"],
    preparation:
      "Separate organic waste from packaging and store it in a covered container.",
    active: true,
  },
  {
    slug: "electronics",
    name: "E-waste",
    summary: "Handle old electronics with care.",
    illustration: "/illustrations/category-electronics.svg",
    examples: ["Small electronic devices", "Cables", "Accessories"],
    preparation:
      "Keep devices intact. Confirm handling requirements for batteries and damaged devices before collection.",
    active: true,
  },
]

export async function getPublicCategories(): Promise<CategoryCatalog> {
  return {
    source: "preview",
    categories: previewCategories.filter((category) => category.active),
  }
}

export async function getPublicCategory(
  slug: string
): Promise<WasteCategory | undefined> {
  const catalog = await getPublicCategories()
  return catalog.categories.find((category) => category.slug === slug)
}
