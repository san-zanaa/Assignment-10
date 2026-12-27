import { cookies } from "next/headers"

export const adminDataCookie = "ecocycle-admin-data-v2"

export async function isAdminDemo() {
  const selected = (await cookies()).get(adminDataCookie)?.value
  if (selected === "demo") return true
  if (selected === "live") return false
  return process.env.ADMIN_DEFAULT_DATASET === "demo"
}
