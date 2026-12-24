import type { Metadata } from "next"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { NotificationCenter } from "@/components/notifications/notification-center"

export const metadata: Metadata = { title: "Notifications | Smart Waste" }

export default function OperatorNotificationsPage() {
  return <RoleGate role="operator">{(user) => <DashboardShell name={user.name} role="operator"><NotificationCenter role="operator" /></DashboardShell>}</RoleGate>
}
