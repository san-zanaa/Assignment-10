import { cookies } from "next/headers"

export const adminDataCookie = "ecocycle-admin-data"

export async function isAdminDemo() {
  return (await cookies()).get(adminDataCookie)?.value === "demo"
}
