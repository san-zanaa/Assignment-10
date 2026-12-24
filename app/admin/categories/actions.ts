"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { apiErrorMessage, assertApiSuccess, customerApi } from "@/lib/customer-api"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

const categoryId = z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/)
const categoryFields = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  pricePerKg: z.number().min(0).max(100000).refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001),
  active: z.boolean().optional(),
}).strict()
type Result = { success: boolean; message: string }

async function save(method: "POST" | "PATCH", path: string, body: unknown): Promise<Result> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to manage categories." }
  try {
    const response = await customerApi(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    await assertApiSuccess(response)
    revalidatePath("/admin/categories")
    revalidatePath("/dashboard/request-pickup")
    revalidatePath("/admin/requests")
    return { success: true, message: method === "POST" ? "Category created." : "Category updated." }
  } catch (error) {
    return { success: false, message: apiErrorMessage(error) }
  }
}

export async function createWasteCategory(input: unknown): Promise<Result> {
  const parsed = categoryFields.safeParse(input)
  if (!parsed.success || parsed.data.active === undefined) return { success: false, message: "Check the category name, description, price and status." }
  return save("POST", "/api/admin/categories", parsed.data)
}

export async function updateWasteCategory(id: string, input: unknown): Promise<Result> {
  const parsedId = categoryId.safeParse(id)
  const parsed = categoryFields.omit({ active: true }).safeParse(input)
  if (!parsedId.success) return { success: false, message: "Invalid category ID." }
  if (!parsed.success) return { success: false, message: "Check the category name, description and price." }
  return save("PATCH", `/api/admin/categories/${encodeURIComponent(parsedId.data)}`, parsed.data)
}

export async function setWasteCategoryActive(id: string, active: boolean, approvedPricePerKg?: number): Promise<Result> {
  const parsedId = categoryId.safeParse(id)
  if (!parsedId.success || typeof active !== "boolean") return { success: false, message: "Choose a valid category status." }
  return save("PATCH", `/api/admin/categories/${encodeURIComponent(parsedId.data)}/status`, { active, approvedPricePerKg })
}

export async function manageCollectionFee(input: unknown): Promise<Result> {
  const parsed = z.object({
    categoryId,
    serviceAreaId: categoryId,
    action: z.enum(["save", "approve", "deactivate"]),
    pricePerKg: categoryFields.shape.pricePerKg,
  }).strict().safeParse(input)
  if (!parsed.success) return { success: false, message: "Check the category, area and BDT/kg fee." }
  const { categoryId: id, serviceAreaId, pricePerKg, action } = parsed.data
  const endpoint = "/api/admin/categories/" + encodeURIComponent(id)
  if (action === "save") return save("PATCH", endpoint, { fee: { serviceAreaId, pricePerKg } })
  return save("PATCH", endpoint + "/status", {
    serviceAreaId,
    active: action === "approve",
    ...(action === "approve" && { approvedPricePerKg: pricePerKg }),
  })
}
