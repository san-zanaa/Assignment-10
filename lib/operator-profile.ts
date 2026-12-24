import { customerApi } from "@/lib/customer-api"
import type { OperatorStatus } from "@/lib/admin-operators"

export type OperatorProfile = {
  isDemo?: boolean
  id: string
  name: string
  email: string
  image: string | null
  createdAt: string | null
  status: OperatorStatus
  phone: string | null
  serviceArea: { id?: string; name: string } | null
}

export type OperatorProfileResult =
  | { success: true; profile: OperatorProfile; message: string }
  | { success: false; message: string; status?: number }

async function profileResponse(
  response: Response
): Promise<OperatorProfileResult> {
  const payload = (await response.json()) as {
    success: boolean
    data?: OperatorProfile
    message?: string
  }
  if (response.ok && payload.success && payload.data)
    return { success: true, profile: payload.data, message: "Profile updated." }
  return {
    success: false,
    status: response.status,
    message:
      payload.message ||
      "The Operator profile service is unavailable. Try again.",
  }
}

export async function getOperatorProfile() {
  return profileResponse(await customerApi("/api/operator/profile"))
}

export async function updateOperatorProfile(name: string) {
  return profileResponse(
    await customerApi("/api/operator/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
  )
}
