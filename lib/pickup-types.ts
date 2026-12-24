import type { CustomerPayment, RequestStatus } from "@/lib/customer-dashboard"

export type PickupCategory = { id: string; name: string; description?: string; pricePerKg: number; serviceAreaId?: string }
export type PickupArea = { id: string; name: string }
export type PickupOptions = {
  categories: PickupCategory[]
  serviceAreas: PickupArea[]
  currency: "BDT"
  maxCategories: number
  maxWeight: number
  minDate: string
}

export type PickupInput = {
  idempotencyKey: string
  categories: { categoryId: string; estimatedWeight: number; notes: string }[]
  contactName: string
  phone: string
  serviceAreaId: string
  address: string
  preferredDate: string
  preferredTime: string
  instructions: string
}

export type PickupConfirmation = {
  id: string
  requestNumber: string
  status: RequestStatus
  paymentStatus: CustomerPayment["status"]
  estimatedFee: number
  currency: "BDT"
}

export type PickupEstimate = {
  lines: {
    categoryId: string
    categoryName: string
    estimatedWeight: number
    unitPrice: number
    estimatedFee: number
  }[]
  estimatedFee: number
  currency: "BDT"
}

export type PickupResult =
  | { success: true; data: PickupConfirmation }
  | { success: false; message: string; retrySameDetails?: boolean }

export const pickupMoney = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
})
