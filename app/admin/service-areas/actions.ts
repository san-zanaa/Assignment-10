"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { apiErrorMessage, assertApiSuccess, customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

const idSchema = z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/)
const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  active: z.literal(false).default(false),
  kind: z.enum(["city", "zone", "area"]).default("area"),
  parentId: idSchema.optional(),
}).strict()
const updateSchema = z.object({ name: z.string().trim().min(2).max(100) }).strict()
type Result = { success: boolean; message: string }

async function save(method: "POST" | "PATCH", path: string, body: unknown): Promise<Result> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to manage service areas." }
  try {
    const response = await customerApi(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    await assertApiSuccess(response)
    revalidatePath("/admin/service-areas")
    revalidatePath("/dashboard")
    revalidatePath("/admin/requests")
    return { success: true, message: method === "POST" ? "Service area created." : "Service area updated." }
  } catch (error) {
    return { success: false, message: apiErrorMessage(error) }
  }
}

export async function createServiceArea(input: unknown): Promise<Result> {
  const parsed = createSchema.safeParse(input)
  if (!parsed.success) return { success: false, message: "Enter a service area name and status." }
  return save("POST", "/api/admin/service-areas", parsed.data)
}
export async function updateServiceArea(id: string, input: unknown): Promise<Result> {
  const parsedId = idSchema.safeParse(id)
  const parsed = updateSchema.safeParse(input)
  if (!parsedId.success) return { success: false, message: "Invalid service area ID." }
  if (!parsed.success) return { success: false, message: "Enter a service area name." }
  return save("PATCH", `/api/admin/service-areas/${encodeURIComponent(parsedId.data)}`, parsed.data)
}
export async function setServiceAreaActive(id: string, active: boolean, verified: boolean): Promise<Result> {
  const parsedId = idSchema.safeParse(id)
  if (!parsedId.success || typeof active !== "boolean") return { success: false, message: "Choose a valid service area status." }
  return save("PATCH", `/api/admin/service-areas/${encodeURIComponent(parsedId.data)}/status`, { active, verified })
}
