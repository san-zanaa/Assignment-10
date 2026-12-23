"use server"

import { revalidatePath } from "next/cache"
import { collectAssignedOperatorRequest } from "@/lib/operator-requests"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export async function markAssignedPickupCollected(requestNumber: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to update a pickup.",
    }
  try {
    const result = await collectAssignedOperatorRequest(requestNumber)
    if (result.success) {
      revalidatePath("/operator/dashboard")
      revalidatePath("/operator/requests")
      revalidatePath(`/operator/requests/${requestNumber}`)
      revalidatePath("/operator/schedule")
      revalidatePath("/dashboard")
      revalidatePath("/dashboard/my-requests")
      revalidatePath(`/dashboard/my-requests/${requestNumber}`)
    }
    return result
  } catch {
    return {
      success: false,
      message:
        "We couldn’t confirm this collection. Refresh and check the request status.",
    }
  }
}
