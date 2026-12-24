import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { NotificationCenter } from "@/components/notifications/notification-center"

export const metadata: Metadata = { title: "Notifications | Smart Waste" }

export default function AdminNotificationsPage() {
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin"><NotificationCenter role="admin" /></DashboardShell>}</RoleGate>
}
