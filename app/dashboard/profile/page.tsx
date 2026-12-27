import type { Metadata } from "next"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { RoleGate } from "@/components/auth/role-gate"
import { ProfileSettings } from "@/components/dashboard/profile-settings"
import { isAuthEmailConfigured } from "@/lib/auth-email"

export const metadata: Metadata = {
  title: "Profile & account settings | EcoCycle",
}

export default function CustomerProfilePage() {
  return (
    <RoleGate role="customer">
      {(user) => (
        <DashboardShell name={user.name}>
          <ProfileSettings
            profile={{
              name: user.name,
              isDemo: user.isDemo === true,
              email: user.email,
              emailVerified: user.emailVerified === true,
              image: user.image ?? null,
              createdAt: user.createdAt.toISOString(),
            }}
            emailDeliveryConfigured={isAuthEmailConfigured()}
          />
        </DashboardShell>
      )}
    </RoleGate>
  )
}
