import { customerApi } from "@/lib/customer-api"

export const paymentStatuses = ["UNPAID", "PENDING", "PAID", "FAILED"] as const
export type PaymentStatus = (typeof paymentStatuses)[number]

export type CustomerPaymentRecord = {
  isDemo?: boolean
  id: string
  transactionId: string
  requestNumber: string
  amount: number
  status: PaymentStatus
  createdAt: string
  verifiedAt?: string
  paymentMethod?: string
  providerReference?: string
  failureReason?: string
  canRetry?: boolean
  paymentProvider?: string
  stripeCheckoutSessionId?: string
  stripePaymentIntentId?: string
  attemptNumber?: number
}

export type PaymentFilters = {
  search: string
  status: PaymentStatus | "ALL"
  from: string
  to: string
  page: number
}

export type PaymentHistory = {
  summary: {
    totalPayments: number
    totalAmountPaid: number
    pendingPayments: number
    failedPayments: number
  }
  records: CustomerPaymentRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function value(
  query: Record<string, string | string[] | undefined>,
  key: string
) {
  return typeof query[key] === "string" ? query[key] : ""
}

function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ""
  const parsed = new Date(`${date}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
    ? date
    : ""
}

export function readPaymentFilters(
  query: Record<string, string | string[] | undefined>
): PaymentFilters {
  const rawPage = value(query, "page")
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1
  const rawStatus = value(query, "status")
  return {
    search: value(query, "search").trim().slice(0, 80),
    status: paymentStatuses.find((status) => status === rawStatus) || "ALL",
    from: validDate(value(query, "from")),
    to: validDate(value(query, "to")),
    page: Math.max(1, Math.min(page, 10000)),
  }
}

export function paymentQuery(filters: PaymentFilters) {
  const query = new URLSearchParams({
    search: filters.search,
    status: filters.status,
    page: String(filters.page),
  })
  if (filters.from) query.set("from", filters.from)
  if (filters.to) query.set("to", filters.to)
  return query.toString()
}

export async function getPaymentHistory(filters: PaymentFilters) {
  const response = await customerApi(
    `/api/customer/payments?${paymentQuery(filters)}`
  )
  if (!response.ok) throw new Error("Payment history unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: PaymentHistory
  }
  if (!result.success || !result.data)
    throw new Error("Payment history unavailable")
  return result.data
}
