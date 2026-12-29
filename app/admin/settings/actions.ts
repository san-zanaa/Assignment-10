"use server"

import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { getAuth } from "@/lib/auth"
import { getSessionUser } from "@/lib/session"
import { readRole } from "@/lib/roles"

export async function revokeAdminOtherSessions() {
  const user = await getSessionUser()
  if (!user || readRole(user) !== "admin") return { success: false, message: "Sign in with an Admin account to manage sessions." }
  try {
    await getAuth().api.revokeOtherSessions({ headers: await headers() })
    revalidatePath("/admin/settings")
    return { success: true, message: "Other active sessions were signed out. This session remains active." }
  } catch {
    return { success: false, message: "Other sessions could not be revoked. Please try again." }
  }
}
