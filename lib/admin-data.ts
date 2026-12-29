import { cookies } from "next/headers"
import { parseMongoDatabaseName } from "@/scripts/mongo-uri-validation.mjs"

export const adminDataCookie = "ecocycle-admin-data-v2"

export async function isAdminDemo() {
  const selected = (await cookies()).get(adminDataCookie)?.value
  if (selected === "demo") return true
  if (selected === "live") return false
  if (process.env.ADMIN_DEFAULT_DATASET === "demo") return true
  if (process.env.ADMIN_DEFAULT_DATASET === "live") return false

  // The local `test` database is the preserved demo dataset. If no explicit
  // Admin dataset preference is configured, show its records by default.
  return (
    process.env.NODE_ENV === "development" &&
    parseMongoDatabaseName(
      process.env.MONGODB_URI?.trim() || process.env.MONGODB_URL?.trim()
    ) === "test"
  )
}
