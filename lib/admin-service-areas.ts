import { customerApi } from "@/lib/customer-api"

export type AdminServiceArea = {
  id: string
  name: string
  active: boolean
  createdAt?: string
  updatedAt?: string
  totalPickupRequests: number
}
export type ServiceAreaFilters = { search: string; status: "ALL" | "ACTIVE" | "INACTIVE"; sort: "name_asc" | "name_desc" | "newest" | "oldest"; page: number }
export type ServiceAreaList = {
  stats: { totalServiceAreas: number; activeServiceAreas: number; inactiveServiceAreas: number; areasWithPickupRequests: number }
  areas: AdminServiceArea[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function value(query: Record<string, string | string[] | undefined>, key: string) { return typeof query[key] === "string" ? query[key].trim() : "" }
export function readServiceAreaFilters(query: Record<string, string | string[] | undefined>): ServiceAreaFilters {
  const rawPage = value(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const rawStatus = value(query, "status")
  const rawSort = value(query, "sort")
  return {
    search: value(query, "search").slice(0, 100),
    status: rawStatus === "ACTIVE" || rawStatus === "INACTIVE" ? rawStatus : "ALL",
    sort: (["name_asc", "name_desc", "newest", "oldest"] as const).find((sort) => sort === rawSort) ?? "name_asc",
    page: Math.max(1, Math.min(page, 10000)),
  }
}
export function serviceAreaQuery(filters: ServiceAreaFilters) { return new URLSearchParams({ search: filters.search, status: filters.status, sort: filters.sort, page: String(filters.page) }).toString() }
export async function getAdminServiceAreas(filters: ServiceAreaFilters) {
  const response = await customerApi(`/api/admin/service-areas?${serviceAreaQuery(filters)}`)
  if (!response.ok) throw new Error("Service area records are unavailable")
  const result = await response.json() as { success: boolean; data?: ServiceAreaList }
  if (!result.success || !result.data) throw new Error("Service area records are unavailable")
  return result.data
}
