import type { Metadata } from "next"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { isAuthEmailConfigured } from "@/lib/auth-email"

export const metadata: Metadata = {
  title: "Reset password | EcoCycle",
  robots: { index: false, follow: false, noarchive: true },
}

export default function ForgotPasswordPage() {
  return (
    <section className="bg-background">
      <div className="page-container grid min-h-[calc(100svh-5rem)] place-items-center py-8 sm:py-12">
        <ForgotPasswordForm emailDeliveryConfigured={isAuthEmailConfigured()} />
      </div>
    </section>
  )
}
