import { customerApi } from "@/lib/customer-api"

export type OperatorRequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"

export type OperatorDashboardRequest = {
  isDemo?: boolean
  requestNumber: string
  customerName: string
  categories: {
    categoryName: string
    estimatedWeight?: number
    actualWeight?: number
    recyclableWeight?: number
    nonRecyclableWeight?: number
    processingStatus?: "PENDING" | "PROCESSED"
  }[]
  pickupAddress: string
  pickupDate: string | null
  scheduledTime: string | null
  status: OperatorRequestStatus
}

export type OperatorDashboard = {
  date: string
  operator: { name: string; image?: string; status: "ACTIVE" | "INACTIVE" }
  stats: {
    totalAssignedRequests: number
    newAssignedRequests: number
    scheduledPickups: number
    completedPickups: number
    pendingPickups: number
    totalActualWeightKg: number
  }
  todaySchedule: OperatorDashboardRequest[]
  recentRequests: OperatorDashboardRequest[]
  progress: {
    completedThisWeek: number
    remainingScheduledPickups: number
    actualWeightThisMonthKg: number
  }
}

export async function getOperatorDashboard(): Promise<OperatorDashboard> {
  const response = await customerApi("/api/operator/dashboard")
  if (!response.ok) throw new Error("Operator dashboard data is unavailable")
  const result = (await response.json()) as {
    success: boolean
    data?: OperatorDashboard
  }
  if (!result.success || !result.data)
    throw new Error("Operator dashboard data is unavailable")
  return result.data
}
