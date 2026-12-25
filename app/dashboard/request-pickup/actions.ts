"use server"

import { revalidatePath } from "next/cache"
import { apiErrorMessage, customerApi, readApiData } from "@/lib/customer-api"
import { z } from "zod"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"
import type { PickupEstimate, PickupOptions, PickupResult } from "@/lib/pickup-types"

export type PickupDialogAccess =
  | { status: "customer"; name: string }
  | { status: "anonymous" }
  | { status: "forbidden"; destination: string }

export async function getPickupDialogAccess(): Promise<PickupDialogAccess> {
  const user = await getSessionUser()
  if (!user) return { status: "anonymous" }
  const role = readRole(user)
  if (role !== "customer") {
    if (!role) return { status: "anonymous" }
    return {
      status: "forbidden",
      destination:
        role === "admin" ? "/admin/dashboard" : "/operator/dashboard",
    }
  }
  return { status: "customer", name: user.name }
}

export type PickupOptionsResult =
  | { success: true; data: PickupOptions }
  | { success: false; message: string }

const pickupOptionsSchema = z.object({
  categories: z.array(z.object({
    id: z.string().min(1),
    name: z.string().trim().min(1),
    description: z.string().optional(),
    pricePerKg: z.number().nonnegative().optional(),
    serviceAreaId: z.string().min(1).optional(),
  })),
  serviceAreas: z.array(z.object({ id: z.string().min(1), name: z.string().trim().min(1) })),
  currency: z.literal("BDT"),
  maxCategories: z.number().int().positive(),
  maxWeight: z.number().positive(),
  minDate: z.iso.date(),
})

export async function loadPickupOptionsForDialog(serviceAreaId?: string): Promise<PickupOptionsResult> {
  try {
    const user = await getSessionUser()
    if (!user || readRole(user) !== "customer")
      return { success: false, message: "Sign in with your customer account to request a pickup." }
    const query = serviceAreaId ? "?serviceAreaId=" + encodeURIComponent(serviceAreaId) : ""
    const response = await customerApi("/api/customer/pickup-options" + query)
    const result = pickupOptionsSchema.safeParse(await readApiData<unknown>(response))
    if (!result.success)
      return { success: false, message: "The pickup API returned incomplete or invalid options. Please retry." }
    return { success: true, data: result.data }
  } catch (error) {
    return { success: false, message: apiErrorMessage(error, "We couldn't load pickup options. Please retry.") }
  }
}

export type PickupEstimateResult =
  | { success: true; data: PickupEstimate }
  | { success: false; message: string }

export async function estimatePickupRequest(input: unknown): Promise<PickupEstimateResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer")
    return { success: false, message: "Sign in with your customer account to review a pickup request." }
  try {
    const response = await customerApi("/api/customer/pickup-options/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    const result = await response.json() as { success: boolean; message?: string; data?: PickupEstimate }
    if (!response.ok || !result.success || !result.data)
      return { success: false, message: result.message || "The server couldn't calculate your estimate. Please check your details." }
    return { success: true, data: result.data }
  } catch {
    return { success: false, message: "We couldn't calculate your estimate. Your details are saved in this form; retry when the service is available." }
  }
}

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
