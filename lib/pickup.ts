import { customerApi } from "@/lib/customer-api"
import type { PickupOptions } from "@/lib/pickup-types"

export async function getPickupOptions(): Promise<PickupOptions> {
  const response = await customerApi("/api/customer/pickup-options")
  if (!response.ok) throw new Error("Pickup options unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: PickupOptions
  }
  if (!result.success || !result.data)
    throw new Error("Pickup options unavailable")
  return result.data
}
