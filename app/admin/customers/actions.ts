"use server"

import { revalidatePath } from "next/cache"
import { apiErrorMessage, assertApiSuccess, customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

type Result = { success: boolean; message: string }
function validId(id: string) { return typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id) }

async function adminRequest(id: string, path: string, body: unknown): Promise<Result> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to manage customers." }
  if (!validId(id)) return { success: false, message: "Invalid customer ID." }
  try {
    const response = await customerApi(`/api/admin/customers/${encodeURIComponent(id)}/${path}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    })
    await assertApiSuccess(response)
    revalidatePath("/admin/customers")
    revalidatePath(`/admin/customers/${encodeURIComponent(id)}`)
    revalidatePath("/admin/requests")
    return { success: true, message: path === "profile" ? "Customer name updated." : "Customer account status updated." }
  } catch (error) {
    return { success: false, message: apiErrorMessage(error) }
  }
}

export async function updateCustomerName(id: string, name: string) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100)
    return { success: false, message: "Enter a name between 2 and 100 characters." }
  return adminRequest(id, "profile", { name: name.trim() })
}

export async function setCustomerActive(id: string, active: boolean) {
  if (typeof active !== "boolean") return { success: false, message: "Choose a valid account status." }
  return adminRequest(id, "status", { active })
}
