import { customerApi } from "@/lib/customer-api"

export type AdminRecyclingFilters = {
  search: string
  category: string
  processingStatus: "ALL" | "PENDING" | "PROCESSED"
  from: string
  to: string
  sort: "date_desc" | "date_asc" | "weight_desc" | "weight_asc"
  page: number
}
export type AdminRecyclingRecord = {
  requestNumber: string
  categoryIndex: number
  customer: { name: string; email: string }
  operator: { name: string; email: string } | null
  categoryName: string
  estimatedWeight: number | null
  actualWeight: number
  recyclableWeight: number | null
  nonRecyclableWeight: number | null
  breakdownBalanced: boolean
  processingStatus: "PENDING" | "PROCESSED"
  processingNotes: string
  collectionDate?: string
  requestStatus: string
  pickup: { serviceAreaName: string; address: string; phone: string }
  timeline: { status: string; at: string }[]
}
export type AdminRecyclingList = {
  stats: { totalCollectedWeight: number; recyclableWeight: number; nonRecyclableWeight: number; recyclingRate: number; completedCollections: number; categoriesProcessed: number }
  categoryBreakdown: { category: string; actualWeight: number; recyclableWeight: number; nonRecyclableWeight: number }[]
  monthly: { month: string; recyclableWeight: number }[]
  categories: string[]
  records: AdminRecyclingRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
function value(query: Record<string, string | string[] | undefined>, key: string) { return typeof query[key] === "string" ? query[key].trim() : "" }
function validDate(date: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ""; const parsed = new Date(`${date}T00:00:00Z`); return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : "" }
export function readAdminRecyclingFilters(query: Record<string, string | string[] | undefined>): AdminRecyclingFilters {
  const rawPage = value(query, "page")
  const from = validDate(value(query, "from")); const to = validDate(value(query, "to"));
  const rawStatus = value(query, "processingStatus"); const rawSort = value(query, "sort")
  return { search: value(query, "search").slice(0, 100), category: value(query, "category").slice(0, 120) || "ALL", processingStatus: rawStatus === "PENDING" || rawStatus === "PROCESSED" ? rawStatus : "ALL", from: from && to && from > to ? "" : from, to: from && to && from > to ? "" : to, sort: (["date_desc", "date_asc", "weight_desc", "weight_asc"] as const).find((sort) => sort === rawSort) || "date_desc", page: /^\d{1,5}$/.test(rawPage) ? Math.max(1, Math.min(Number(rawPage), 10000)) : 1 }
}
export function adminRecyclingQuery(filters: AdminRecyclingFilters) { return new URLSearchParams({ ...filters, page: String(filters.page) }).toString() }
export async function getAdminRecycling(filters: AdminRecyclingFilters) {
  const response = await customerApi(`/api/admin/recycling?${adminRecyclingQuery(filters)}`)
  if (!response.ok) throw new Error("Recycling records are unavailable")
  const result = await response.json() as { success: boolean; data?: AdminRecyclingList }
  if (!result.success || !result.data) throw new Error("Recycling records are unavailable")
  return result.data
}
export async function getAdminRecyclingRecord(requestNumber: string, categoryIndex: number) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber) || !Number.isInteger(categoryIndex) || categoryIndex < 0 || categoryIndex > 99) return null
  const response = await customerApi(`/api/admin/recycling/${encodeURIComponent(requestNumber)}/${categoryIndex}`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error("Recycling record details are unavailable")
  const result = await response.json() as { success: boolean; data?: AdminRecyclingRecord }
  if (!result.success || !result.data) throw new Error("Recycling record details are unavailable")
  return result.data
}
