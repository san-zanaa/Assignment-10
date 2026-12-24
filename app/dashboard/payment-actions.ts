"use server"

import { customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export async function startPickupPayment(requestNumber: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer") return { success: false as const, message: "Sign in with your customer account to pay." }
  if (typeof requestNumber !== "string" || !/^[A-Za-z0-9_-]{4,80}$/.test(requestNumber)) return { success: false as const, message: "Invalid pickup request." }
  try {
    const response = await customerApi("/api/customer/payments/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestNumber }) })
    const result = await response.json() as { success: boolean; message?: string; data?: { url?: string } }
    if (!response.ok || !result.success || !result.data?.url) return { success: false as const, message: result.message || "Checkout could not be started. Please retry." }
    return { success: true as const, url: result.data.url }
  } catch { return { success: false as const, message: "Payment service is unavailable. Please retry." } }
}

export async function getPickupPaymentStatus(paymentId: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer") return { success: false as const, message: "Sign in again to check payment status." }
  if (typeof paymentId !== "string" || !/^[a-f\d]{24}$/i.test(paymentId)) return { success: false as const, message: "Invalid payment reference." }
  try {
    const response = await customerApi(`/api/customer/payments/${encodeURIComponent(paymentId)}`)
    const result = await response.json() as { success: boolean; message?: string; data?: { status?: string; requestNumber?: string; canRetry?: boolean } }
    if (!response.ok || !result.success || !result.data) return { success: false as const, message: result.message || "Payment status is unavailable." }
    return { success: true as const, data: result.data }
  } catch { return { success: false as const, message: "Payment status is temporarily unavailable." } }
}

export async function cancelPickupCheckout(paymentId: string) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "customer" || !/^[a-f\d]{24}$/i.test(paymentId)) return { success: false as const }
  try {
    const response = await customerApi(`/api/customer/payments/${encodeURIComponent(paymentId)}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
    const result = await response.json() as { success: boolean }
    return { success: response.ok && result.success }
  } catch { return { success: false as const } }
}
