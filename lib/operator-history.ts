import { customerApi } from "@/lib/customer-api"
import type { OperatorAssignedRequest } from "@/lib/operator-requests"

export const collectionHistoryStatuses = [
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
] as const
export type CollectionHistoryStatus = (typeof collectionHistoryStatuses)[number]
export function isCollectionHistoryStatus(
  value: string
): value is CollectionHistoryStatus {
  return collectionHistoryStatuses.some((status) => status === value)
}
export type CollectionHistoryFilters = {
  search: string
  category: string
  status: CollectionHistoryStatus | "ALL"
  from: string
  to: string
  sort: "newest" | "oldest"
  page: number
}

export type CollectionHistoryRecord = {
  isDemo?: boolean
  requestNumber: string
  customerName: string
  pickupAddress: string
  serviceAreaName: string
  scheduledDate: string | null
  scheduledTime: string | null
  collectionDate: string | null
  status: CollectionHistoryStatus
  categories: OperatorAssignedRequest["categories"]
}

export type CollectionHistoryData = {
  records: CollectionHistoryRecord[]
  categories: string[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
    ? value
    : ""
}

export function readCollectionHistoryFilters(
  query: Record<string, string | string[] | undefined>
): CollectionHistoryFilters {
  const value = (key: string) =>
    typeof query[key] === "string" ? query[key].trim() : ""
  const status =
    collectionHistoryStatuses.find((item) => item === value("status")) ?? "ALL"
  const page = /^[1-9]\d{0,4}$/.test(value("page"))
    ? Math.min(Number(value("page")), 10000)
    : 1
  return {
    search: value("search").slice(0, 100),
    category: value("category").slice(0, 120),
    status,
    from: validDate(value("from")),
    to: validDate(value("to")),
    sort: value("sort") === "oldest" ? "oldest" : "newest",
    page,
  }
}

export function collectionHistoryQuery(filters: CollectionHistoryFilters) {
  return new URLSearchParams({
    ...filters,
    page: String(filters.page),
  }).toString()
}

export function collectionHistoryHref(
  filters: CollectionHistoryFilters,
  page: number
) {
  return `/operator/history?${collectionHistoryQuery({ ...filters, page })}`
}

export async function getCollectionHistory(filters: CollectionHistoryFilters) {
  const response = await customerApi(
    `/api/operator/history?${collectionHistoryQuery(filters)}`
  )
  if (!response.ok) throw new Error("Collection history is unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: CollectionHistoryData
  }
  if (!result.success || !result.data)
    throw new Error("Collection history is unavailable")
  return result.data
}
