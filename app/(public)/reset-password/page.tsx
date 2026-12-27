import type { Metadata } from "next"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"

export const metadata: Metadata = {
  title: "Choose a new password | EcoCycle",
  robots: { index: false, follow: false, noarchive: true },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[]
    error?: string | string[]
  }>
}) {
  const query = await searchParams
  const token = typeof query.token === "string" ? query.token : undefined
  const invalidLink = Boolean(query.error)

  return (
    <section className="bg-background">
      <div className="page-container grid min-h-[calc(100svh-5rem)] place-items-center py-8 sm:py-12">
        <ResetPasswordForm token={token} invalidLink={invalidLink} />
      </div>
    </section>
  )
}
