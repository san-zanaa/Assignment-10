import { customerApi } from "@/lib/customer-api"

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
  isDemo?: boolean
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
  isDemo?: boolean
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
  const query = new URLSearchParams({
    requestsPage: String(requestsPage),
    paymentsPage: String(paymentsPage),
  })
  const response = await customerApi(`/api/customer/dashboard?${query}`)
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
