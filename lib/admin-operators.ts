import { customerApi, readApiData, readApiDetail } from "@/lib/customer-api"

export type OperatorStatus = "ACTIVE" | "INACTIVE" | "BANNED"
export type AdminOperator = {
  isDemo?: boolean
  id: string
  name: string
  email: string
  image?: string
  createdAt?: string
  updatedAt?: string
  status: OperatorStatus
  currentAssignedRequests: number
  completedPickups: number
  latestActivityAt?: string
}
export type OperatorFilters = {
  search: string
  status: "ALL" | OperatorStatus
  sort: "newest" | "oldest" | "name_asc" | "name_desc"
  page: number
}
export type OperatorList = {
  stats: {
    totalOperators: number
    activeOperators: number
    inactiveOperators: number
    currentlyAssignedOperators: number
    availableOperators: number
    completedPickups: number
  }
  operators: AdminOperator[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
export type OperatorRequest = {
  isDemo?: boolean
  requestNumber: string
  customerName?: string
  status: string
  pickupAddress?: string
  serviceAreaName?: string
  categories: { categoryName?: string; estimatedWeight?: number; actualWeight?: number }[]
  createdAt?: string
  updatedAt?: string
}
export type OperatorDetail = {
  operator: AdminOperator
  serviceArea: { id?: string; name?: string } | null
  phone: string | null
  requests: OperatorRequest[]
}

function value(query: Record<string, string | string[] | undefined>, key: string) { return typeof query[key] === "string" ? query[key].trim() : "" }
export function readOperatorFilters(query: Record<string, string | string[] | undefined>): OperatorFilters {
  const rawPage = value(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const status = value(query, "status")
  const statuses = ["ACTIVE", "INACTIVE", "BANNED"] as const
  const sort = value(query, "sort")
  return {
    search: value(query, "search").slice(0, 100),
    status: statuses.find((item) => item === status) ?? "ALL",
    sort: (["newest", "oldest", "name_asc", "name_desc"] as const).find((item) => item === sort) ?? "newest",
    page: Math.max(1, Math.min(page, 10000)),
  }
}
export function operatorQuery(filters: OperatorFilters) { return new URLSearchParams({ search: filters.search, status: filters.status, sort: filters.sort, page: String(filters.page) }).toString() }
export async function getAdminOperators(filters: OperatorFilters) {
  const response = await customerApi(`/api/admin/operators?${operatorQuery(filters)}`)
  return readApiData<OperatorList>(response)
}
export async function getAdminOperator(id: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null
  const response = await customerApi(`/api/admin/operators/${encodeURIComponent(id)}`)
  return readApiDetail<OperatorDetail>(response, "Operator not found")
}
