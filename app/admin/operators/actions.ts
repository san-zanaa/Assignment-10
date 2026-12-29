"use server"

import { headers } from "next/headers"
import { isAdminDemo } from "@/lib/admin-data"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getAuth } from "@/lib/auth"
import { apiErrorMessage, assertApiSuccess, customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy"

type ActionResult = { success: boolean; message: string }
const operatorIdSchema = z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/)
const operatorCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
}).strict()

export async function createOperatorAccount(input: { name: string; email: string; password: string }): Promise<ActionResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to create operators." }
  if (await isAdminDemo()) {
    return { success: false, message: "Return to live data to create an operator account." }
  }
  const parsed = operatorCreateSchema.safeParse(input)
  if (!parsed.success) return { success: false, message: `Enter a valid name, email and password of at least ${MIN_PASSWORD_LENGTH} characters.` }
  try {
    const result = await getAuth().api.createUser({
      headers: await headers(),
      body: { ...parsed.data, role: "operator" },
    })
    revalidatePath("/admin/operators")
    return { success: true, message: `Operator account created for ${result.user.email}.` }
  } catch (error) {
    const status = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : 0
    const body = typeof error === "object" && error !== null && "body" in error && typeof error.body === "object" && error.body !== null ? error.body as { message?: string; code?: string } : undefined
    if (body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" || body?.code === "USER_ALREADY_EXISTS")
      return { success: false, message: "An account with that email already exists." }
    if (status === 401 || status === 403) return { success: false, message: "Your Admin authorization could not be verified. Sign in again." }
    if (status >= 500) return { success: false, message: "Better Auth could not save the operator account. Check the database connection and try again." }
    return { success: false, message: "The operator account could not be created. Check the details and try again." }
  }
}

async function updateOperator(id: string, path: "profile" | "status", body: Record<string, string | boolean>): Promise<ActionResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to manage operators." }
  const parsedId = operatorIdSchema.safeParse(id)
  if (!parsedId.success) return { success: false, message: "Invalid operator ID." }
  try {
    const result = await customerApi(`/api/admin/operators/${encodeURIComponent(parsedId.data)}/${path}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    })
    await assertApiSuccess(result)
    revalidatePath("/admin/operators")
    revalidatePath(`/admin/operators/${encodeURIComponent(parsedId.data)}`)
    revalidatePath("/admin/requests")
    return { success: true, message: path === "profile" ? "Operator name updated." : "Operator account status updated." }
  } catch (error) {
    return { success: false, message: apiErrorMessage(error) }
  }
}

export async function updateOperatorName(id: string, name: string) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100)
    return { success: false, message: "Enter a name between 2 and 100 characters." }
  return updateOperator(id, "profile", { name: name.trim() })
}

export async function setOperatorActive(id: string, active: boolean) {
  if (typeof active !== "boolean") return { success: false, message: "Choose a valid account status." }
  return updateOperator(id, "status", { active })
}
