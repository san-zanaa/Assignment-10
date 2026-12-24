"use server"

import { revalidatePath } from "next/cache"
import { customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"
import type { PickupResult } from "@/lib/pickup-types"

export async function submitPickupRequest(
  input: unknown
): Promise<PickupResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer")
    return {
      success: false,
      message: "Sign in with your customer account to submit a pickup request.",
    }

  try {
    const response = await customerApi("/api/customer/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    const result = (await response.json()) as PickupResult
    if (response.ok && result.success) {
      revalidatePath("/dashboard")
      revalidatePath("/dashboard/my-requests")
      revalidatePath("/admin/dashboard")
      revalidatePath("/admin/requests")
      revalidatePath("/admin/analytics")
      return result
    }
    if ([400, 409, 422].includes(response.status) && !result.success) {
      return {
        success: false,
        message: result.message,
        retrySameDetails: response.status === 409,
      }
    }
    if (response.status === 401 || response.status === 403)
      return {
        success: false,
        message: "Your customer session is unavailable. Please sign in again.",
      }
    return {
      success: false,
      message:
        "We couldn't confirm your request. Retry the same details to check for a saved request.",
      retrySameDetails: true,
    }
  } catch {
    return {
      success: false,
      message:
        "We couldn't confirm your request. Retry the same details to check for a saved request.",
      retrySameDetails: true,
    }
  }
}
