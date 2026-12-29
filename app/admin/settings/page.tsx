import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"
import { ArrowLeft } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { buttonVariants } from "@/components/ui/button"
import { AdminSettings } from "@/components/admin/admin-settings"
import { isAuthEmailConfigured } from "@/lib/auth-email"
import { getAuth } from "@/lib/auth"

export const metadata: Metadata = { title: "Admin settings | EcoCycle" }

export default function AdminSettingsPage() {
  return <RoleGate role="admin">{(user) => <DashboardShell name={user.name} role="admin">
    <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden="true" /> Admin dashboard</Link>
    <AdminSettingsData user={user} />
  </DashboardShell>}</RoleGate>
}

async function AdminSettingsData({ user }: { user: { name: string; email: string; emailVerified?: boolean; image?: string | null; createdAt: Date } }) {
  let sessionId: string | null = null
  let sessionsAvailable = false
  let sessionsIssue = "Your session could not be verified. Please sign in again."
  let sessions: { id: string; createdAt: string; expiresAt: string; userAgent: string; current: boolean }[] = []
  try {
    const requestHeaders = await headers()
    const current = await getAuth().api.getSession({ headers: requestHeaders })
    sessionId = current?.session.id ?? null
    if (sessionId) {
      sessionsIssue = "Better Auth could not load the active sessions. Please retry."
      const active = await getAuth().api.listSessions({ headers: requestHeaders })
      sessions = active.map((session) => ({ id: session.id, createdAt: session.createdAt.toISOString(), expiresAt: session.expiresAt.toISOString(), userAgent: session.userAgent || "Device details unavailable", current: session.id === sessionId }))
      sessionsAvailable = true
    }
  } catch {
    sessions = []
  }
  return <AdminSettings profile={{ name: user.name, email: user.email, emailVerified: user.emailVerified === true, image: user.image ?? null, createdAt: user.createdAt.toISOString() }} emailDeliveryConfigured={isAuthEmailConfigured()} sessions={sessions} sessionsAvailable={sessionsAvailable} sessionsIssue={sessionsIssue} />
}
