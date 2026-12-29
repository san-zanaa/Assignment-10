import { customerApi, readApiData } from "@/lib/customer-api"

export type AdminWasteCategory = {
  isDemo?: boolean
  id: string
  name: string
  description: string
  pricePerKg: number | null
  serviceAreaId?: string
  areaName?: string
  pendingApproval?: boolean
  active: boolean
  createdAt?: string
  updatedAt?: string
}
export type CategoryFilters = { search: string; status: "ALL" | "ACTIVE" | "INACTIVE"; sort: "name_asc" | "name_desc" | "newest" | "oldest"; page: number }
export type AdminCategoryList = {
  feeAreas: { id: string; name: string }[]
  feeCatalog: {
    id: string
    name: string
    description: string
    serviceAreaId?: string
    active: boolean
    fees: { serviceAreaId: string; pricePerKg: number; active: boolean; status: "DRAFT" | "PENDING" | "APPROVED" | "DEACTIVATED" }[]
  }[]
  stats: { totalCategories: number; activeCategories: number; inactiveCategories: number; pricingConfigurations: number }
  categories: AdminWasteCategory[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function value(query: Record<string, string | string[] | undefined>, key: string) { return typeof query[key] === "string" ? query[key].trim() : "" }
export function readCategoryFilters(query: Record<string, string | string[] | undefined>): CategoryFilters {
  const rawPage = value(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const status = value(query, "status")
  const sort = value(query, "sort")
  return {
    search: value(query, "search").slice(0, 100),
    status: status === "ACTIVE" || status === "INACTIVE" ? status : "ALL",
    sort: sort === "name_desc" || sort === "newest" || sort === "oldest" ? sort : "name_asc",
    page: Math.max(1, Math.min(page, 10000)),
  }
}
export function categoryQuery(filters: CategoryFilters) {
  return new URLSearchParams({ search: filters.search, status: filters.status, sort: filters.sort, page: String(filters.page) }).toString()
}
export async function getAdminCategories(filters: CategoryFilters) {
  const response = await customerApi(`/api/admin/categories?${categoryQuery(filters)}`)
  return readApiData<AdminCategoryList>(response)
}
