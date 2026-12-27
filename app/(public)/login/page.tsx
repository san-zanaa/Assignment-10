import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { Recycle } from "lucide-react"
import { SignInForm } from "@/components/auth/sign-in-form"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getSessionRole } from "@/lib/session"
import { safePostAuthPath } from "@/lib/auth-return"

export const metadata: Metadata = {
  title: "Sign in | EcoCycle",
  robots: { index: false, follow: false, noarchive: true },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[]
    error?: string | string[]
    reset?: string | string[]
  }>
}) {
  const query = await searchParams
  const returnTo = safePostAuthPath(query.returnTo)
  const role = await getSessionRole()
  if (role)
    redirect(role === "customer" && returnTo ? returnTo : ROLE_DASHBOARD[role])

  return (
    <section className="bg-background">
      <div className="page-container grid min-h-[calc(100svh-5rem)] items-center py-6 sm:py-12 lg:py-16">
        <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-2xl border bg-card shadow-[0_24px_70px_-40px_rgba(23,59,42,0.35)] lg:min-h-[39rem] lg:grid-cols-[1fr_1.05fr] lg:rounded-3xl">
          <div className="relative isolate overflow-hidden bg-forest px-5 py-6 text-warm-white sm:px-8 sm:py-9 lg:flex lg:flex-col lg:justify-start lg:p-10 xl:p-12">
            <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[47%] opacity-80 lg:inset-x-0 lg:top-auto lg:bottom-0 lg:h-[64%] lg:w-full lg:opacity-100">
              <Image
                src="/illustrations/auth-community-recycling.svg"
                alt=""
                fill
                sizes="(min-width: 1024px) 560px, 45vw"
                unoptimized
                className="object-cover object-bottom lg:object-contain lg:object-bottom"
              />
            </div>
            <div className="relative max-w-[64%] lg:max-w-sm">
              <div className="mb-4 flex size-10 items-center justify-center rounded-xl border border-mint/30 bg-mint/10 text-lime lg:mb-6 lg:size-12">
                <Recycle aria-hidden="true" className="size-5 lg:size-6" />
              </div>
              <p className="text-xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl lg:text-4xl">
                Small actions. Greener tomorrow.
              </p>
              <p className="mt-3 hidden max-w-xs text-sm leading-relaxed text-mint lg:block lg:text-base">
                Continue your journey towards cleaner communities and more
                responsible recycling.
              </p>
            </div>
          </div>

          <div className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-12 sm:py-12 lg:px-10 xl:px-16">
            <SignInForm
              returnTo={returnTo ?? undefined}
              googleEnabled={Boolean(
                process.env.GOOGLE_CLIENT_ID?.trim() &&
                process.env.GOOGLE_CLIENT_SECRET?.trim()
              )}
              googleError={query.error === "google"}
              passwordResetSuccess={query.reset === "success"}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
