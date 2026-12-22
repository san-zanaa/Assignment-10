import { headers } from "next/headers"
import { auth } from "@/lib/auth"

export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"

export type CustomerRequest = {
  id: string
  requestNumber: string
  categories: {
    name: string
    estimatedWeight?: number
    actualWeight?: number
  }[]
  status: RequestStatus
  createdAt: string
  estimatedFee?: number
  finalFee?: number
}

export type CustomerPayment = {
  id: string
  requestNumber?: string
  amount: number
  status: "UNPAID" | "PENDING" | "PAID" | "FAILED"
  createdAt: string
  verifiedAt?: string
}

export type CustomerOverview = {
  totalRequests: number
  pendingRequests: number
  completedCollections: number
  totalPaid: number
  requests: CustomerRequest[]
  requestPage: number
  payments: CustomerPayment[]
  paymentPage: number
  totalPayments: number
  impact: {
    recyclableWeight: number
    nonRecyclableWeight: number
    processedCategories: number
  }
}

export async function getCustomerOverview(
  requestsPage: number,
  paymentsPage: number
): Promise<CustomerOverview> {
  const { token } = await auth.api.getToken({ headers: await headers() })
  const apiUrl = (
    process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
  ).replace(/\/+$/, "")
  const query = new URLSearchParams({
    requestsPage: String(requestsPage),
    paymentsPage: String(paymentsPage),
  })
  const response = await fetch(`${apiUrl}/api/customer/dashboard?${query}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw new Error("Customer overview unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: CustomerOverview
  }
  if (!result.success || !result.data)
    throw new Error("Customer overview unavailable")
  return result.data
}

export function readPage(value: string | string[] | undefined) {
  const page =
    typeof value === "string" && /^\d{1,5}$/.test(value) ? Number(value) : 1
  return Math.max(1, Math.min(10000, page))
}
