"use server"

import { revalidatePath } from "next/cache"
import {
  apiErrorMessage,
  assertApiSuccess,
  customerApi,
} from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export type AdminRequestAction = "approve" | "reject" | "assign" | "schedule"

export async function runAdminRequestAction(
  requestNumber: string,
  action: AdminRequestAction,
  payload: Record<string, string>
): Promise<{ success: boolean; message: string }> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin")
    return {
      success: false,
      message: "Sign in with an Admin account to manage requests.",
    }
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber))
    return { success: false, message: "Invalid request number." }

  if (
    !["approve", "reject", "assign", "schedule"].includes(action) ||
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  )
    return { success: false, message: "The request action is invalid." }

  const paths: Record<AdminRequestAction, string> = {
    approve: "approve",
    reject: "reject",
    assign: "assign",
    schedule: "schedule",
  }
  const allowedKeys: Record<AdminRequestAction, string[]> = {
    approve: [],
    reject: ["reason"],
    assign: ["operatorId", "scheduledDate", "scheduledTime"],
    schedule: ["scheduledDate", "scheduledTime"],
  }
  if (
    !Object.keys(payload).every((key) => allowedKeys[action].includes(key)) ||
    (!allowedKeys[action].every((key) => key in payload) &&
      action !== "approve")
  )
    return { success: false, message: "The request action fields are invalid." }

  try {
    const response = await customerApi(
      `/api/admin/requests/${encodeURIComponent(requestNumber)}/${paths[action]}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    )
    await assertApiSuccess(response)
    revalidatePath("/admin/dashboard")
    revalidatePath("/admin/analytics")
    revalidatePath("/admin/requests")
    revalidatePath("/operator/dashboard")
    revalidatePath("/operator/requests")
    revalidatePath("/operator/schedule")
    revalidatePath(`/operator/requests/${requestNumber}`)
    revalidatePath(`/admin/requests/${requestNumber}`)
    revalidatePath(`/dashboard/my-requests/${requestNumber}`)
    revalidatePath("/dashboard/my-requests")
    revalidatePath("/dashboard")
    return {
      success: true,
      message:
        action === "approve"
          ? "Request approved."
          : action === "reject"
            ? "Request rejected."
            : action === "assign"
              ? "Operator assigned and pickup scheduled."
              : "Pickup schedule updated.",
    }
  } catch (error) {
    return {
      success: false,
      message: apiErrorMessage(
        error,
        "We couldn't confirm that action. Refresh the request and try again."
      ),
    }
  }
}
