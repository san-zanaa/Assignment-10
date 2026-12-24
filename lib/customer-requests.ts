import { customerApi } from "@/lib/customer-api"
import {
  readPage,
  type RequestStatus,
  type CustomerPayment,
} from "@/lib/customer-dashboard"

export const requestStatuses: readonly RequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
]

export type ManagedRequest = {
  isDemo?: boolean
  id: string
  requestNumber: string
  status: RequestStatus
  paymentStatus?: CustomerPayment["status"]
  createdAt: string
  estimatedFee?: number
  finalFee?: number
  canCancel: boolean
  categories: {
    categoryName: string
    estimatedWeight?: number
    actualWeight?: number
    unitPrice?: number
    notes?: string
    processingStatus?: "PENDING" | "PROCESSED"
    recyclableWeight?: number
    nonRecyclableWeight?: number
  }[]
  pickup: {
    address?: string
    serviceAreaName?: string
    preferredDate?: string
    preferredTime?: string
    scheduledDate?: string
    scheduledTime?: string
    contactName?: string
    phone?: string
    instructions?: string
  }
}

export type RequestDetail = ManagedRequest & {
  operatorName?: string
  rejectionReason?: string
  timeline: { status: RequestStatus; at?: string }[]
  payments: Pick<
    CustomerPayment,
    "status" | "amount" | "createdAt" | "verifiedAt"
  >[]
}

export type RequestFilters = {
  search: string
  status: RequestStatus | "ALL"
  from: string
  to: string
  sort: "newest" | "oldest"
  page: number
}

export type RequestList = {
  counts: {
    total: number
    pending: number
    completed: number
    cancelledOrRejected: number
  }
  requests: ManagedRequest[]
  filteredTotal: number
  page: number
  pageSize: number
}

export function readRequestFilters(
  query: Record<string, string | string[] | undefined>
): RequestFilters {
  const value = (key: string) =>
    typeof query[key] === "string" ? query[key] : ""
  const parseDate = (key: string) => {
    const date = value(key)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ""
    const parsed = new Date(`${date}T00:00:00Z`)
    return Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === date
      ? date
      : ""
  }
  const status =
    requestStatuses.find((status) => status === value("status")) || "ALL"
  return {
    search: value("search").trim().slice(0, 80),
    status,
    from: parseDate("from"),
    to: parseDate("to"),
    sort: value("sort") === "oldest" ? "oldest" : "newest",
    page: readPage(query.page),
  }
}

export function requestQuery(filters: RequestFilters) {
  const query = new URLSearchParams({
    status: filters.status,
    sort: filters.sort,
    page: String(filters.page),
  })
  if (filters.search) query.set("search", filters.search)
  if (filters.from) query.set("from", filters.from)
  if (filters.to) query.set("to", filters.to)
  return query.toString()
}

export async function getMyRequests(
  filters: RequestFilters
): Promise<RequestList> {
  const response = await customerApi(
    `/api/customer/requests?${requestQuery(filters)}`
  )
  if (!response.ok) throw new Error("Request list unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: RequestList
  }
  if (!result.success || !result.data)
    throw new Error("Request list unavailable")
  return result.data
}

export async function getMyRequest(
  requestNumber: string
): Promise<RequestDetail | null> {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)) return null
  const response = await customerApi(
    `/api/customer/requests/${encodeURIComponent(requestNumber)}`
  )
  if (response.status === 404) return null
  if (!response.ok) throw new Error("Request details unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: RequestDetail
  }
  if (!result.success || !result.data)
    throw new Error("Request details unavailable")
  return result.data
}
