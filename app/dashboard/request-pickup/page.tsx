import { redirect } from "next/navigation"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getSessionRole } from "@/lib/session"

export default async function RequestPickupRedirect() {
  const role = await getSessionRole()
  if (role === "customer") redirect("/dashboard?openPickupRequest=1")
  if (role) redirect(ROLE_DASHBOARD[role])
  redirect("/login?returnTo=%2Fdashboard%3FopenPickupRequest%3D1")
}
