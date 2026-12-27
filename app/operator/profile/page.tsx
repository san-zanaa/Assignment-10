import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { RoleGate } from "@/components/auth/role-gate"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { CustomerAvatar } from "@/components/admin/customer-management"
import { OperatorProfileSettings } from "@/components/operator/operator-profile-settings"
import { isAuthEmailConfigured } from "@/lib/auth-email"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  AccessDeniedState,
  ErrorState,
  Skeleton,
  UnauthorizedState,
} from "@/components/ui/states"
import {
  getOperatorProfile,
  type OperatorProfileResult,
} from "@/lib/operator-profile"

export const metadata: Metadata = { title: "Operator profile | EcoCycle" }

function safeAccountImage(value: string | null) {
  if (!value) return undefined
  const image = value.trim()
  if (image.startsWith("/") && !image.startsWith("//")) return image
  try {
    const url = new URL(image)
    if (url.protocol === "http:" || url.protocol === "https:") return image
  } catch {
    return undefined
  }
  return undefined
}

async function ProfileData({ email, emailVerified }: { email: string; emailVerified: boolean }) {
  let result: OperatorProfileResult
  try {
    result = await getOperatorProfile()
  } catch {
    result = {
      success: false as const,
      message: "The Operator profile service is unavailable. Try again.",
    }
  }
  if (!result.success)
    return (
      <Card>
        {result.status === 401 ? (
          <UnauthorizedState
            action={
              <Link href="/login" className={buttonVariants()}>
                Sign in
              </Link>
            }
          />
        ) : result.status === 403 ? (
          <AccessDeniedState description="Your Operator account is unavailable for profile access." />
        ) : (
          <ErrorState
            title="Profile unavailable"
            description={result.message}
            action={
              <Link
                href="/operator/profile"
                className={buttonVariants({ variant: "outline" })}
              >
                Try again
              </Link>
            }
          />
        )}
      </Card>
    )
  return (
    <OperatorProfileSettings
      profile={result.profile}
      email={email}
      emailVerified={emailVerified}
      emailDeliveryConfigured={isAuthEmailConfigured()}
      avatar={
        <CustomerAvatar
          customer={{
            name: result.profile.name,
            image: safeAccountImage(result.profile.image),
          }}
        />
      }
    />
  )
}

export default function OperatorProfilePage() {
  return (
    <RoleGate role="operator">
      {(user) => (
        <DashboardShell role="operator" name={user.name}>
          <Link
            href="/operator/dashboard"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft aria-hidden="true" /> Operator dashboard
          </Link>
          <Suspense
            fallback={
              <div
                role="status"
                aria-label="Loading Operator profile"
                className="space-y-4"
              >
                <Skeleton className="h-32" />
                <div className="grid gap-4 xl:grid-cols-2">
                  <Skeleton className="h-72" />
                  <Skeleton className="h-72" />
                </div>
              </div>
            }
          >
            <ProfileData email={user.email} emailVerified={user.emailVerified === true} />
          </Suspense>
        </DashboardShell>
      )}
    </RoleGate>
  )
}
