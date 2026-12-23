"use server"

import { revalidatePath } from "next/cache"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"
import {
  updateOperatorProfile,
  type OperatorProfileResult,
} from "@/lib/operator-profile"

export async function saveOperatorProfile(
  name: string
): Promise<OperatorProfileResult> {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "operator")
    return {
      success: false,
      message: "Sign in with an Operator account to update your profile.",
    }
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100
  )
    return {
      success: false,
      message: "Enter a name between 2 and 100 characters.",
    }
  try {
    const result = await updateOperatorProfile(name.trim())
    if (result.success) {
      revalidatePath("/operator/profile")
      revalidatePath("/operator/dashboard")
      revalidatePath("/admin/operators")
      revalidatePath(`/admin/operators/${result.profile.id}`)
    }
    return result
  } catch {
    return {
      success: false,
      message: "The Operator profile service is unavailable. Try again.",
    }
  }
}
