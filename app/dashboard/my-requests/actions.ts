"use server"

import { revalidatePath } from "next/cache"
import { customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export async function cancelMyRequest(
  requestNumber: string
): Promise<{ success: boolean; message: string }> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer")
    return {
      success: false,
      message: "Sign in with your customer account to cancel a request.",
    }
  if (
    typeof requestNumber !== "string" ||
    !/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)
  )
    return { success: false, message: "Invalid request number." }

  try {
    const response = await customerApi(
      `/api/customer/requests/${encodeURIComponent(requestNumber)}/cancel`,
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
      revalidatePath("/dashboard")
      revalidatePath("/admin/dashboard")
      revalidatePath("/admin/requests")
      revalidatePath(`/admin/requests/${requestNumber}`)
      revalidatePath("/admin/analytics")
      revalidatePath("/operator/dashboard")
      revalidatePath("/operator/requests")
      revalidatePath("/operator/schedule")
      revalidatePath(`/operator/requests/${requestNumber}`)
      revalidatePath("/dashboard/my-requests")
      revalidatePath(`/dashboard/my-requests/${requestNumber}`)
      return {
        success: true,
        message: "Your pickup request has been cancelled.",
      }
    }
    if ([400, 404, 409].includes(response.status))
      return {
        success: false,
        message: result.message || "This request cannot be cancelled.",
      }
    if (response.status === 401 || response.status === 403)
      return {
        success: false,
        message: "Your customer session is unavailable. Please sign in again.",
      }
  } catch {
    // The cancellation is idempotent, so retrying can safely confirm its result.
  }
  return {
    success: false,
    message: "We couldn't confirm the cancellation. Please try again.",
  }
}
