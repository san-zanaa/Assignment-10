import { customerApi } from "@/lib/customer-api"
import {
  adminRequestStatuses,
  type AdminRequestStatus,
} from "@/lib/admin-requests"

export type OperatorRequestFilters = {
  search: string
  status: AdminRequestStatus | "ALL"
  category: string
  pickupDate: string
  sort: "pickup_asc" | "pickup_desc" | "created_newest" | "created_oldest"
  page: number
}

export type OperatorAssignedRequest = {
  isDemo?: boolean
  id: string
  requestNumber: string
  customer: { name: string; phone: string }
  categories: {
    categoryName: string
    estimatedWeight?: number
    actualWeight?: number
    recyclableWeight?: number
    nonRecyclableWeight?: number
    processingStatus?: "PENDING" | "PROCESSED"
    processedAt?: string
  }[]
  pickup: {
    contactName?: string
    address: string
    serviceAreaName: string
    preferredDate: string | null
    preferredTime: string | null
    scheduledDate: string | null
    scheduledTime: string | null
    instructions?: string
  }
  status: AdminRequestStatus
  operator: { name?: string; assignedAt?: string | null } | null
  assignedAt: string | null
  createdAt?: string | null
  timeline?: {
    status: AdminRequestStatus
    at: string
    previousStatus?: AdminRequestStatus
  }[]
  collectionDate?: string | null
  weightRecording?: { allowed: boolean; maxWeight: number }
  recyclingRecording?: { allowed: boolean }
}

export type ActualWeightInput = { categoryIndex: number; actualWeight: number }
export type ActualWeightResult =
  | { success: true; message: string; request: OperatorAssignedRequest }
  | { success: false; message: string }

export type RecyclingWeightInput = {
  categoryIndex: number
  recyclableWeight: number
  nonRecyclableWeight: number
}
export type RecyclingWeightResult =
  | { success: true; message: string; request: OperatorAssignedRequest }
  | { success: false; message: string }

export type OperatorRequestList = {
  stats: {
    totalAssignedRequests: number
    newAssignedRequests: number
    scheduledPickups: number
    collectedRequests: number
    completedRequests: number
    cancelledRequests: number
  }
  requests: OperatorAssignedRequest[]
  categories: string[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

const statusValues: readonly string[] = adminRequestStatuses
const sortValues = [
  "pickup_asc",
  "pickup_desc",
  "created_newest",
  "created_oldest",
] as const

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

export function readOperatorRequestFilters(
  query: Record<string, string | string[] | undefined>
): OperatorRequestFilters {
  const rawPage = queryValue(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const rawStatus = queryValue(query, "status")
  const rawSort = queryValue(query, "sort")
  return {
    search: queryValue(query, "search").slice(0, 100),
    status: statusValues.includes(rawStatus)
      ? (rawStatus as AdminRequestStatus)
      : "ALL",
    category: queryValue(query, "category").slice(0, 120),
    pickupDate: validDate(queryValue(query, "pickupDate")),
    sort: sortValues.find((item) => item === rawSort) ?? "pickup_asc",
    page: Math.max(1, Math.min(page, 10000)),
  }
}

export function operatorRequestQuery(filters: OperatorRequestFilters) {
  return new URLSearchParams({
    search: filters.search,
    status: filters.status,
    category: filters.category,
    pickupDate: filters.pickupDate,
    sort: filters.sort,
    page: String(filters.page),
  }).toString()
}

async function data<T>(response: Response, message: string): Promise<T> {
  if (!response.ok) throw new Error(message)
  const result = (await response.json()) as { success: boolean; data?: T }
  if (!result.success || !result.data) throw new Error(message)
  return result.data
}

export async function getOperatorRequests(filters: OperatorRequestFilters) {
  const response = await customerApi(
    `/api/operator/requests?${operatorRequestQuery(filters)}`
  )
  return data<OperatorRequestList>(
    response,
    "Assigned requests are unavailable"
  )
}

export async function getOperatorRequest(requestNumber: string) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber))
    return { status: "not-found" } as const
  const response = await customerApi(
    `/api/operator/requests/${encodeURIComponent(requestNumber)}`
  )
  if (response.status === 404) return { status: "not-found" } as const
  if (response.status === 401) return { status: "unauthorized" } as const
  if (response.status === 403) return { status: "forbidden" } as const
  const request = await data<OperatorAssignedRequest>(
    response,
    "Assigned request details are unavailable"
  )
  return { status: "success", request } as const
}

export async function collectAssignedOperatorRequest(requestNumber: string) {
  if (
    typeof requestNumber !== "string" ||
    !/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)
  )
    return { success: false as const, message: "Invalid request number." }
  const response = await customerApi(
    `/api/operator/requests/${encodeURIComponent(requestNumber)}/collect`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }
  )
  const result = (await response.json()) as {
    success: boolean
    message?: string
  }
  if (response.status === 401 || response.status === 403)
    return {
      success: false,
      message: "Your Operator session is unavailable. Sign in again.",
    }
  if (response.ok && result.success)
    return { success: true, message: "Pickup marked as collected." }
  if ([400, 404, 409].includes(response.status))
    return {
      success: false,
      message:
        result.message || "This assigned pickup can’t be marked collected.",
    }
  return {
    success: false,
    message:
      "We couldn’t confirm this collection. Refresh and check the request status.",
  }
}

export async function recordAssignedOperatorWeights(
  requestNumber: string,
  weights: ActualWeightInput[]
): Promise<ActualWeightResult> {
  if (
    typeof requestNumber !== "string" ||
    !/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)
  )
    return { success: false, message: "Invalid request number." }
  const response = await customerApi(
    `/api/operator/requests/${encodeURIComponent(requestNumber)}/weights`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weights }),
    }
  )
  const result = (await response.json()) as {
    success: boolean
    message?: string
    data?: OperatorAssignedRequest
  }
  if (response.ok && result.success && result.data)
    return {
      success: true,
      message: "Actual weights saved. The request is awaiting payment.",
      request: result.data,
    }
  if (response.status === 401 || response.status === 403)
    return {
      success: false,
      message: "Your Operator session is unavailable. Sign in again.",
    }
  if ([400, 404, 409].includes(response.status))
    return {
      success: false,
      message: result.message || "Actual weights could not be saved.",
    }
  return {
    success: false,
    message:
      "We couldn’t save the weights. Refresh and check the request before retrying.",
  }
}

export async function recordAssignedOperatorRecycling(
  requestNumber: string,
  breakdown: RecyclingWeightInput
): Promise<RecyclingWeightResult> {
  if (
    typeof requestNumber !== "string" ||
    !/^[A-Za-z0-9_-]{1,100}$/.test(requestNumber)
  )
    return { success: false, message: "Invalid request number." }
  const response = await customerApi(
    `/api/operator/requests/${encodeURIComponent(requestNumber)}/recycling`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(breakdown),
    }
  )
  const result = (await response.json()) as {
    success: boolean
    message?: string
    data?: OperatorAssignedRequest
  }
  if (response.ok && result.success && result.data)
    return {
      success: true,
      message:
        result.data.status === "COMPLETED"
          ? "All categories processed. Pickup completed."
          : "Recycling breakdown saved and category processed.",
      request: result.data,
    }
  if (response.status === 401 || response.status === 403)
    return {
      success: false,
      message: "Your Operator session is unavailable. Sign in again.",
    }
  if ([400, 404, 409].includes(response.status))
    return {
      success: false,
      message: result.message || "Recycling weights could not be saved.",
    }
  return {
    success: false,
    message:
      "We couldn’t save the recycling breakdown. Refresh and check the request before retrying.",
  }
}
