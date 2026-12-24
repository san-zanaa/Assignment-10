"use server"

import { revalidatePath } from "next/cache"
import { apiErrorMessage, assertApiSuccess, customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"
import { isAdminDemo } from "@/lib/admin-data"

export async function updateBuybackRate(id: string, revision: number, form: FormData) {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin" || await isAdminDemo())
    return "Sign in as an Admin and select live data."
  if (!/^[a-f0-9]{24}$/i.test(id)) return "Invalid buyback rate."
  const action = form.get("action")
  const body = action === "propose"
    ? { action, revision, ratePerKg: Number(form.get("ratePerKg")) }
    : { action, revision }
  try {
    const response = await customerApi("/api/admin/buyback-rates/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    await assertApiSuccess(response)
    revalidatePath("/admin/categories")
    return ""
  } catch (error) {
    return apiErrorMessage(error)
  }
}
