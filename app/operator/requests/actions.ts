"use server"

import { revalidatePath } from "next/cache"
import { customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export async function markAssignedPickupCollected(requestNumber: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to update a pickup.",
    }
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber))
    return { success: false, message: "Invalid request number." }
  try {
    const response = await customerApi(
      `/api/operator/requests/${encodeURIComponent(requestNumber)}/collect`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }
    )
    const result = (await response.json()) as {
      success: boolean
      message?: string
    }
    if (response.ok && result.success) {
      revalidatePath("/operator/dashboard")
      revalidatePath("/operator/requests")
      revalidatePath(`/operator/requests/${requestNumber}`)
      return { success: true, message: "Pickup marked as collected." }
    }
    if (
      response.status === 404 ||
      response.status === 409 ||
      response.status === 400
    )
      return {
        success: false,
        message:
          result.message || "This assigned pickup can’t be marked collected.",
      }
    if (response.status === 401 || response.status === 403)
      return {
        success: false,
        message: "Your Operator session is unavailable. Sign in again.",
      }
  } catch {
    return {
      success: false,
      message:
        "We couldn’t confirm this collection. Refresh and check the request status.",
    }
  }
  return {
    success: false,
    message:
      "We couldn’t confirm this collection. Refresh and check the request status.",
  }
}
