"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { adminDataCookie } from "@/lib/admin-data"
import { getSessionRole } from "@/lib/session"

export async function selectAdminData(form: FormData) {
  if ((await getSessionRole()) !== "admin") return
  const value = form.get("dataset")
  if (value !== "demo" && value !== "live") return
  const store = await cookies()
  store.set(adminDataCookie, value, {
    path: "/admin",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  })
  redirect("/admin/dashboard")
}
