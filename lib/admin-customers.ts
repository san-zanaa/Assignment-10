import { customerApi } from "@/lib/customer-api"

export type AdminCustomerStatus = "ACTIVE" | "INACTIVE" | "BANNED"
export type AdminCustomer = {
  id: string
  name: string
  email: string
  image?: string
  createdAt: string
  status: AdminCustomerStatus
  totalRequests: number
  completedRequests: number
  latestRequestAt?: string
  latestRequestNumber?: string
  latestPickupPhone?: string
}
export type AdminCustomerFilters = {
  search: string
  status: "ALL" | AdminCustomerStatus
  from: string
  to: string
  sort: "newest" | "oldest" | "name_asc" | "name_desc"
  page: number
}
export type AdminCustomerList = {
  stats: {
    totalCustomers: number
    activeCustomers: number
    inactiveCustomers: number
    recentlyRegistered: number
    customersWithRequests: number
  }
  customers: AdminCustomer[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
export type CustomerRequestHistory = {
  requestNumber: string
  status: string
  paymentStatus?: string
  categories: { categoryName?: string; estimatedWeight?: number; actualWeight?: number }[]
  pickupPhone?: string
  createdAt?: string
  updatedAt?: string
  estimatedFee?: number
  finalFee?: number
}
export type AdminCustomerDetail = {
  customer: AdminCustomer & { updatedAt?: string; cancelledOrRejected?: number }
  requests: CustomerRequestHistory[]
  recyclingImpact: {
    totalCollectedWeight: number
    recyclableWeight: number
    nonRecyclableWeight: number
    recyclingRate: number
    completedCollections: number
  }
}

function getValue(query: Record<string, string | string[] | undefined>, key: string) {
  return typeof query[key] === "string" ? query[key].trim() : ""
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : ""
}
export function readAdminCustomerFilters(query: Record<string, string | string[] | undefined>): AdminCustomerFilters {
  const pageValue = getValue(query, "page")
  const page = /^\d{1,5}$/.test(pageValue) ? Number(pageValue) : 1
  const status = getValue(query, "status")
  const allowed = ["ACTIVE", "INACTIVE", "BANNED"] as const
  return {
    search: getValue(query, "search").slice(0, 100),
    status: allowed.find((item) => item === status) ?? "ALL",
    from: validDate(getValue(query, "from")),
    to: validDate(getValue(query, "to")),
    sort: (["newest", "oldest", "name_asc", "name_desc"] as const).find((item) => item === getValue(query, "sort")) ?? "newest",
    page: Math.max(1, Math.min(page, 10000)),
  }
}
export function adminCustomerQuery(filters: AdminCustomerFilters) {
  return new URLSearchParams({ ...filters, page: String(filters.page) }).toString()
}
async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) throw new Error(fallback)
  const result = (await response.json()) as { success: boolean; data?: T }
  if (!result.success || !result.data) throw new Error(fallback)
  return result.data
}
export async function getAdminCustomers(filters: AdminCustomerFilters) {
  const response = await customerApi(`/api/admin/customers?${adminCustomerQuery(filters)}`)
  return readResponse<AdminCustomerList>(response, "Customer records are unavailable")
}
export async function getAdminCustomer(id: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null
  const response = await customerApi(`/api/admin/customers/${encodeURIComponent(id)}`)
  if (response.status === 404) return null
  return readResponse<AdminCustomerDetail>(response, "Customer details are unavailable")
}
