import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { SignUpForm } from "@/components/auth/sign-up-form"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getSessionRole } from "@/lib/session"
import { safePostAuthPath } from "@/lib/auth-return"
import { isAuthEmailConfigured } from "@/lib/auth-email"

export const metadata: Metadata = { title: "Create account | Smart Waste" }

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[]
    error?: string | string[]
  }>
}) {
  const query = await searchParams
  const returnTo = safePostAuthPath(query.returnTo)
  const role = await getSessionRole()
  if (role)
    redirect(role === "customer" && returnTo ? returnTo : ROLE_DASHBOARD[role])

  return (
    <section className="relative isolate overflow-hidden bg-cream">
      {/* Illustrated environment: compact banner on mobile, full panel on desktop */}
      <div className="relative h-52 overflow-hidden bg-forest sm:h-60 lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[46%]">
        <Image
          src="/illustrations/auth-community-recycling.svg"
          alt=""
          fill
          sizes="(min-width: 1024px) 46vw, 100vw"
          unoptimized
          className="object-cover object-bottom"
        />
        <div className="absolute inset-x-0 top-0 hidden flex-col gap-2 p-10 lg:flex">
          <p className="max-w-xs text-2xl font-extrabold tracking-tight text-warm-white">
            Every collection counts.
          </p>
          <p className="max-w-xs text-sm leading-relaxed text-mint">
            Create your account and take your waste from collection to
            responsible recycling.
          </p>
        </div>
      </div>

      <div className="relative page-container grid gap-8 py-10 sm:py-14 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
        <div aria-hidden="true" className="hidden lg:block" />
        <div className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
          <SignUpForm
            returnTo={returnTo ?? undefined}
            googleEnabled={Boolean(
              process.env.GOOGLE_CLIENT_ID?.trim() &&
              process.env.GOOGLE_CLIENT_SECRET?.trim()
            )}
            googleError={query.error === "google"}
            emailDeliveryConfigured={isAuthEmailConfigured()}
          />
        </div>
      </div>

      {/* Restrained foliage accents */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute top-10 right-[47%] hidden size-24 -rotate-12 text-light-green/70 lg:block"
        fill="currentColor"
      >
        <path d="M10 96C10 52 44 16 108 10 104 74 70 106 10 96Z" />
        <path
          d="M18 90C44 66 70 44 100 22"
          stroke="currentColor"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          opacity=".6"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute bottom-12 left-[46%] hidden size-20 rotate-[24deg] text-light-green/60 lg:block"
        fill="currentColor"
      >
        <path d="M10 96C10 52 44 16 108 10 104 74 70 106 10 96Z" />
      </svg>
    </section>
  )
}
