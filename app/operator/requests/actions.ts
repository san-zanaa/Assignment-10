"use server"

import { revalidatePath } from "next/cache"
import {
  collectAssignedOperatorRequest,
  recordAssignedOperatorWeights,
  recordAssignedOperatorRecycling,
  type ActualWeightInput,
  type ActualWeightResult,
  type RecyclingWeightInput,
  type RecyclingWeightResult,
} from "@/lib/operator-requests"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

function revalidatePickup(requestNumber: string) {
  revalidatePath("/operator/dashboard")
  revalidatePath("/operator/requests")
  revalidatePath(`/operator/requests/${requestNumber}`)
  revalidatePath("/operator/schedule")
  revalidatePath("/operator/history")
  revalidatePath("/dashboard")
  revalidatePath("/dashboard/my-requests")
  revalidatePath(`/dashboard/my-requests/${requestNumber}`)
}

export async function markAssignedPickupCollected(requestNumber: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to update a pickup.",
    }
  try {
    const result = await collectAssignedOperatorRequest(requestNumber)
    if (result.success) revalidatePickup(requestNumber)
    return result
  } catch {
    return {
      success: false,
      message:
        "We couldn’t confirm this collection. Refresh and check the request status.",
    }
  }
}

export async function saveAssignedPickupWeights(
  requestNumber: string,
  weights: ActualWeightInput[]
): Promise<ActualWeightResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to record weights.",
    }
  try {
    const result = await recordAssignedOperatorWeights(requestNumber, weights)
    if (result.success) {
      revalidatePickup(requestNumber)
      revalidatePath("/admin/dashboard")
      revalidatePath("/admin/requests")
      revalidatePath(`/admin/requests/${requestNumber}`)
      revalidatePath("/admin/analytics")
      revalidatePath("/admin/recycling")
    }
    return result
  } catch {
    return {
      success: false,
      message:
        "We couldn’t save the weights. Refresh and check the request before retrying.",
    }
  }
}

export async function saveAssignedPickupRecycling(
  requestNumber: string,
  breakdown: RecyclingWeightInput
): Promise<RecyclingWeightResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to record recycling.",
    }
  try {
    const result = await recordAssignedOperatorRecycling(
      requestNumber,
      breakdown
    )
    if (result.success) {
      revalidatePickup(requestNumber)
      revalidatePath("/operator/recycling")
      revalidatePath("/dashboard/recycling-impact")
      revalidatePath("/admin/dashboard")
      revalidatePath("/admin/requests")
      revalidatePath(`/admin/requests/${requestNumber}`)
      revalidatePath("/admin/recycling")
      revalidatePath(
        `/admin/recycling/${requestNumber}/${breakdown.categoryIndex}`
      )
      revalidatePath("/admin/analytics")
    }
    return result
  } catch {
    return {
      success: false,
      message:
        "We couldn’t save the recycling breakdown. Refresh and check the request before retrying.",
    }
  }
}
