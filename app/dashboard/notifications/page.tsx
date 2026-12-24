import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { NotificationCenter } from "@/components/notifications/notification-center"

export const metadata: Metadata = { title: "Notifications | Smart Waste" }

export default function CustomerNotificationsPage() {
  return <RoleGate role="customer">{(user) => <DashboardShell name={user.name}><NotificationCenter role="customer" /></DashboardShell>}</RoleGate>
}
