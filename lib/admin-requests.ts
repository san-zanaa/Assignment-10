import { customerApi } from "@/lib/customer-api"

export const adminRequestStatuses = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const

export type AdminRequestStatus = (typeof adminRequestStatuses)[number]

export type AdminRequest = {
  id: string
  requestNumber: string
  customer: { name: string; email?: string }
  categories: {
    categoryName: string
    estimatedWeight?: number
    actualWeight?: number
    unitPrice?: number
    notes?: string
    recyclableWeight?: number
    nonRecyclableWeight?: number
    processingStatus?: "PENDING" | "PROCESSED"
  }[]
  pickup: {
    contactName?: string
    phone?: string
    address?: string
    serviceAreaName?: string
    preferredDate?: string
    preferredTime?: string
    preferredAt?: string
    scheduledDate?: string
    scheduledTime?: string
    scheduledAt?: string
    instructions?: string
  }
  status: AdminRequestStatus
  paymentStatus?: "UNPAID" | "PENDING" | "PAID" | "FAILED"
  operator: { id?: string; name: string; email?: string } | null
  estimatedFee?: number
  finalFee?: number
  createdAt: string
  timeline?: { status: AdminRequestStatus; at: string }[]
  rejectionReason?: string
}

export type AdminRequestFilters = {
  search: string
  status: AdminRequestStatus | "ALL"
  category: string
  serviceArea: string
  from: string
  to: string
  sort: "newest" | "oldest"
  page: number
}

export type AdminRequestList = {
  stats: {
    totalRequests: number
    newRequests: number
    approvedRequests: number
    scheduledRequests: number
    collectedRequests: number
    completedRequests: number
    rejectedRequests: number
  }
  requests: AdminRequest[]
  filters: { categories: string[]; serviceAreas: string[] }
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type EligibleOperator = { id: string; name: string; email?: string }

export function adminRequestQuery(filters: AdminRequestFilters) {
  return new URLSearchParams({
    search: filters.search,
    status: filters.status,
    category: filters.category,
    serviceArea: filters.serviceArea,
    from: filters.from,
    to: filters.to,
    sort: filters.sort,
    page: String(filters.page),
  }).toString()
}

function queryValue(
  query: Record<string, string | string[] | undefined>,
  key: string
) {
  return typeof query[key] === "string" ? query[key].trim() : ""
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
    ? value
    : ""
}

export function readAdminRequestFilters(
  query: Record<string, string | string[] | undefined>
): AdminRequestFilters {
  const rawPage = queryValue(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const rawStatus = queryValue(query, "status")
  return {
    search: queryValue(query, "search").slice(0, 100),
    status: adminRequestStatuses.find((status) => status === rawStatus) || "ALL",
    category: queryValue(query, "category").slice(0, 120),
    serviceArea: queryValue(query, "serviceArea").slice(0, 120),
    from: validDate(queryValue(query, "from")),
    to: validDate(queryValue(query, "to")),
    sort: queryValue(query, "sort") === "oldest" ? "oldest" : "newest",
    page: Math.max(1, Math.min(page, 10000)),
  }
}

export async function getAdminRequests(filters: AdminRequestFilters) {
  const response = await customerApi(`/api/admin/requests?${adminRequestQuery(filters)}`)
  if (!response.ok) throw new Error("Admin requests unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: AdminRequestList
  }
  if (!result.success || !result.data)
    throw new Error("Admin requests unavailable")
  return result.data
}

export async function getAdminRequest(requestNumber: string) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)) return null
  const response = await customerApi(
    `/api/admin/requests/${encodeURIComponent(requestNumber)}`
  )
  if (response.status === 404) return null
  if (!response.ok) throw new Error("Admin request details unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: AdminRequest
  }
  if (!result.success || !result.data)
    throw new Error("Admin request details unavailable")
  return result.data
}

export async function getEligibleOperators() {
  const response = await customerApi("/api/admin/requests/options")
  if (!response.ok) throw new Error("Operator list unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: { operators: EligibleOperator[] }
  }
  if (!result.success || !result.data)
    throw new Error("Operator list unavailable")
  return result.data.operators
}
