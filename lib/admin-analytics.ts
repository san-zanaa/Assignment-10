import { customerApi } from "@/lib/customer-api"

export type AnalyticsFilters = { period: "7d" | "30d" | "90d" | "year" | "custom"; from: string; to: string }
export type AnalyticsData = {
  range: { from: string; to: string }
  overview: { totalCustomers: number; activeCustomers: number; totalOperators: number; activeOperators: number; totalPickupRequests: number; completedPickupRequests: number; pendingPickupRequests: number; totalCollectedWeight: number; totalRecyclableWeight: number; recyclingRate: number; totalVerifiedRevenue: number }
  requests: { byStatus: { status: string; count: number }[]; byCategory: { category: string; requests: number; estimatedWeight: number }[]; byServiceArea: { serviceArea: string; requests: number }[]; trend: { date: string; count: number }[]; outcomes: { completed: number; rejected: number; cancelled: number }; averageCompletionHours: number | null; completionSampleSize: number }
  collections: { totalActualWeight: number; totalEstimatedWeight: number; categories: { category: string; actualWeight: number; recyclableWeight: number; nonRecyclableWeight: number }[]; byServiceArea: { serviceArea: string; actualWeight: number; recyclableWeight: number }[]; monthly: { month: string; actualWeight: number; recyclableWeight: number }[]; recyclableWeight: number; nonRecyclableWeight: number; categoriesProcessed: number }
  payments: { verifiedRevenue: number; successfulCount: number; pendingCount: number; failedCount: number; byMethod: { method: string; amount: number; count: number }[]; daily: { date: string; amount: number; count: number }[]; monthly: { month: string; amount: number; count: number }[] }
  operators: { total: number; active: number; assignedRequests: number; performance: { name: string; assignedRequestCount: number; completedRequestCount: number; actualCollectedWeight: number }[] }
  customers: { total: number; active: number; withRequests: number; withCompletedRequests: number; repeatRequestCustomers: number; registrations: { date: string; count: number }[] }
}
function read(query: Record<string, string | string[] | undefined>, key: string) { return typeof query[key] === "string" ? query[key].trim() : "" }
function validDate(value: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""; const parsed = new Date(`${value}T00:00:00Z`); return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : "" }
export function readAnalyticsFilters(query: Record<string, string | string[] | undefined>): AnalyticsFilters {
  const rawPeriod = read(query, "period")
  const period = (["7d", "30d", "90d", "year", "custom"] as const).find((item) => item === rawPeriod) || "30d"
  const from = validDate(read(query, "from")); const to = validDate(read(query, "to"))
  return { period: period === "custom" && (!from || !to || from > to) ? "30d" : period, from: from && to && from > to ? "" : from, to: from && to && from > to ? "" : to }
}
export function analyticsQuery(filters: AnalyticsFilters) { return new URLSearchParams({ period: filters.period, ...(filters.period === "custom" ? { from: filters.from, to: filters.to } : {}) }).toString() }
export async function getAdminAnalytics(filters: AnalyticsFilters) {
  const response = await customerApi(`/api/admin/analytics?${analyticsQuery(filters)}`)
  if (!response.ok) throw new Error("Analytics are unavailable")
  const result = await response.json() as { success: boolean; data?: AnalyticsData }
  if (!result.success || !result.data) throw new Error("Analytics are unavailable")
  return result.data
}
