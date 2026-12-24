import { customerApi, readApiData, readApiDetail } from "@/lib/customer-api"

export const adminPaymentStatuses = ["UNPAID", "PENDING", "PAID", "FAILED"] as const
export type AdminPaymentStatus = (typeof adminPaymentStatuses)[number]
export type AdminPaymentFilters = {
  search: string
  status: AdminPaymentStatus | "ALL"
  method: string
  from: string
  to: string
  sort: "date_desc" | "date_asc" | "amount_desc" | "amount_asc"
  page: number
}
export type AdminPayment = {
  isDemo?: boolean
  id: string
  transactionId: string
  requestNumber: string
  customer: { name: string; email: string }
  amount: number
  paymentMethod: string
  status: AdminPaymentStatus
  createdAt?: string
  verifiedAt?: string
  updatedAt?: string
  providerReference?: string
  paymentProvider?: string
  amountMinor?: number
  currency?: string
  stripeCheckoutSessionId?: string
  stripePaymentIntentId?: string
  attemptNumber?: number
  expiresAt?: string
  webhookEventIds?: string[]
  failureReason?: string
  request?: {
    requestNumber: string
    status?: string
    paymentStatus?: string
    finalFee?: number
    createdAt?: string
    pickup?: { serviceAreaName?: string; preferredDate?: string; preferredTime?: string }
  } | null
}
export type AdminPaymentList = {
  stats: {
    totalPayments: number
    totalRevenue: number
    successfulPayments: number
    pendingPayments: number
    failedPayments: number
    unpaidRequests: number
    todayRevenue: number
    monthRevenue: number
    revenueByMethod: { method: string; amount: number }[]
  }
  methods: string[]
  payments: AdminPayment[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function queryValue(query: Record<string, string | string[] | undefined>, key: string) {
  return typeof query[key] === "string" ? query[key].trim() : ""
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : ""
}
export function readAdminPaymentFilters(query: Record<string, string | string[] | undefined>): AdminPaymentFilters {
  const rawStatus = queryValue(query, "status")
  const rawPage = queryValue(query, "page")
  const from = validDate(queryValue(query, "from"))
  const to = validDate(queryValue(query, "to"))
  return {
    search: queryValue(query, "search").slice(0, 100),
    status: adminPaymentStatuses.find((status) => status === rawStatus) || "ALL",
    method: queryValue(query, "method").slice(0, 60) || "ALL",
    from: from && to && from > to ? "" : from,
    to: from && to && from > to ? "" : to,
    sort: (["date_desc", "date_asc", "amount_desc", "amount_asc"] as const).find((sort) => sort === queryValue(query, "sort")) || "date_desc",
    page: /^\d{1,5}$/.test(rawPage) ? Math.max(1, Math.min(Number(rawPage), 10000)) : 1,
  }
}
export function adminPaymentQuery(filters: AdminPaymentFilters) {
  const { from, to, ...rest } = filters
  return new URLSearchParams({ ...rest, ...(from ? { from } : {}), ...(to ? { to } : {}), page: String(filters.page) }).toString()
}
export async function getAdminPayments(filters: AdminPaymentFilters) {
  const response = await customerApi(`/api/admin/payments?${adminPaymentQuery(filters)}`)
  return readApiData<AdminPaymentList>(response)
}
export async function getAdminPayment(paymentId: string) {
  if (!/^[a-f\d]{24}$/i.test(paymentId)) return null
  const response = await customerApi(`/api/admin/payments/${encodeURIComponent(paymentId)}`)
  return readApiDetail<AdminPayment>(response, "Payment not found")
}
