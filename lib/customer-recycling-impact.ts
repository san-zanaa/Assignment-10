import { customerApi } from "@/lib/customer-api"

export type RecyclingImpactRecord = {
  isDemo?: boolean
  requestNumber: string
  categoryName: string
  actualWeight: number
  recyclableWeight: number
  nonRecyclableWeight: number
  collectionDate: string | null
}

export type RecyclingImpact = {
  summary: {
    totalCollectedWeight: number
    recyclableWeight: number
    nonRecyclableWeight: number
    recyclingRate: number
    completedCollections: number
  }
  categoryBreakdown: {
    categoryName: string
    collectedWeight: number
    recyclableWeight: number
    nonRecyclableWeight: number
  }[]
  monthlyRecycling: { month: string; recyclableWeight: number }[]
  recentRecords: RecyclingImpactRecord[]
}

export async function getCustomerRecyclingImpact(): Promise<RecyclingImpact> {
  const response = await customerApi("/api/customer/recycling-impact")
  if (!response.ok) throw new Error("Recycling impact unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: RecyclingImpact
  }
  if (!result.success || !result.data)
    throw new Error("Recycling impact unavailable")
  return result.data
}
