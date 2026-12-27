import type { Metadata } from "next"
import { VerifyEmailForm } from "@/components/auth/verify-email-form"
import { isAuthEmailConfigured } from "@/lib/auth-email"
import { safePostAuthPath } from "@/lib/auth-return"

export const metadata: Metadata = {
  title: "Verify email | EcoCycle",
  robots: { index: false, follow: false, noarchive: true },
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    verified?: string | string[]
    error?: string | string[]
    returnTo?: string | string[]
  }>
}) {
  const query = await searchParams
  const error = typeof query.error === "string" ? query.error.toLowerCase() : ""

  return (
    <section className="bg-background">
      <div className="page-container grid min-h-[calc(100svh-5rem)] place-items-center py-8 sm:py-12">
        <VerifyEmailForm
          verified={query.verified === "1"}
          verificationError={Boolean(error)}
          returnTo={safePostAuthPath(query.returnTo) ?? undefined}
          emailDeliveryConfigured={isAuthEmailConfigured()}
        />
      </div>
    </section>
  )
}
