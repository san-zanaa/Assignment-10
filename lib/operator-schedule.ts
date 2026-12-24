import { customerApi } from "@/lib/customer-api"
import {
  adminRequestStatuses,
  type AdminRequestStatus,
} from "@/lib/admin-requests"

export type OperatorScheduleView = "day" | "week" | "month"
export type OperatorScheduleFilters = {
  view: OperatorScheduleView
  date: string
  status: AdminRequestStatus | "ALL"
  upcomingDate: string
}

export type OperatorScheduleItem = {
  isDemo?: boolean
  requestNumber: string
  customerName: string
  customerPhone: string
  categories: { categoryName: string; estimatedWeight?: number }[]
  pickupAddress: string
  serviceAreaName: string
  scheduledDate: string | null
  scheduledTime: string | null
  scheduledAt: string | null
  status: AdminRequestStatus
}

export type OperatorScheduleData = {
  today: string
  stats: {
    scheduledToday: number
    upcomingPickups: number
    completedPickupsToday: number
    pendingPickups: number
    overduePickups: number
  }
  events: OperatorScheduleItem[]
  upcoming: OperatorScheduleItem[]
  upcomingTotal: number
  upcomingLimit: number
  range: { from: string; to: string }
}

const views: readonly string[] = ["day", "week", "month"]
const statuses: readonly string[] = adminRequestStatuses

function queryValue(
  query: Record<string, string | string[] | undefined>,
  key: string
) {
  return typeof query[key] === "string" ? query[key].trim() : ""
}

export function validScheduleDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : ""
}

function addDays(value: string, count: number) {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

function weekStart(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  return addDays(value, -date.getUTCDay())
}

function rangeFor(view: OperatorScheduleView, date: string) {
  if (view === "day") return { from: date, to: date }
  if (view === "week") {
    const from = weekStart(date)
    return { from, to: addDays(from, 6) }
  }
  const firstOfMonth = `${date.slice(0, 7)}-01`
  const from = weekStart(firstOfMonth)
  return { from, to: addDays(from, 41) }
}

export function readOperatorScheduleFilters(
  query: Record<string, string | string[] | undefined>,
  today: string
) {
  const rawView = queryValue(query, "view")
  const rawStatus = queryValue(query, "status")
  return {
    view: (views.includes(rawView) ? rawView : "week") as OperatorScheduleView,
    date: validScheduleDate(queryValue(query, "date")) || today,
    status: statuses.includes(rawStatus)
      ? (rawStatus as AdminRequestStatus)
      : "ALL",
    upcomingDate: validScheduleDate(queryValue(query, "upcomingDate")),
  } satisfies OperatorScheduleFilters
}

export function scheduleRange(filters: OperatorScheduleFilters) {
  return rangeFor(filters.view, filters.date)
}

export function operatorScheduleQuery(filters: OperatorScheduleFilters) {
  const range = scheduleRange(filters)
  return new URLSearchParams({
    from: range.from,
    to: range.to,
    status: filters.status,
    upcomingDate: filters.upcomingDate,
  }).toString()
}

export function scheduleHref(
  filters: OperatorScheduleFilters,
  changes: Partial<OperatorScheduleFilters>
) {
  const next = { ...filters, ...changes }
  const query = new URLSearchParams({ view: next.view, date: next.date })
  if (next.status !== "ALL") query.set("status", next.status)
  if (next.upcomingDate) query.set("upcomingDate", next.upcomingDate)
  return `/operator/schedule?${query.toString()}`
}

export function moveScheduleDate(
  filters: OperatorScheduleFilters,
  direction: -1 | 1
) {
  const amount = filters.view === "day" ? 1 : filters.view === "week" ? 7 : 1
  if (filters.view !== "month") return addDays(filters.date, direction * amount)
  const date = new Date(`${filters.date}T00:00:00Z`)
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + direction)
  return date.toISOString().slice(0, 10)
}

export async function getOperatorSchedule(filters: OperatorScheduleFilters) {
  const response = await customerApi(
    `/api/operator/schedule?${operatorScheduleQuery(filters)}`
  )
  if (!response.ok) throw new Error("Operator schedule is unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: OperatorScheduleData
  }
  if (!result.success || !result.data)
    throw new Error("Operator schedule is unavailable")
  return result.data
}
