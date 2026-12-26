"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Loader2, Mail } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function VerifyEmailForm({
  verified = false,
  verificationError = false,
  emailDeliveryConfigured,
  returnTo,
}: {
  verified?: boolean
  verificationError?: boolean
  emailDeliveryConfigured: boolean
  returnTo?: string
}) {
  const [email, setEmail] = useState("")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const normalizedEmail = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError("Enter a valid email address.")
      setMessage(null)
      return
    }

    setPending(true)
    setError(null)
    setMessage(null)
    try {
      const callbackURL = new URL(
        "/verify-email?verified=1",
        window.location.origin
      )
      const result = await authClient.sendVerificationEmail({
        email: normalizedEmail,
        callbackURL: callbackURL.toString(),
      })
      if (result.error) {
        setError(
          result.error.status === 429
            ? "Too many requests. Wait a minute before asking for another email."
            : "We could not process that request. Please try again shortly."
        )
        return
      }
      setMessage(
        emailDeliveryConfigured
          ? "If this address needs verification, an email request was accepted. Check your inbox and spam folder; delivery depends on the configured email provider."
          : "The request was received, but email delivery is not configured in this environment. A verification link cannot be sent yet."
      )
    } catch {
      setError("We could not reach the account service. Please try again.")
    } finally {
      setPending(false)
    }
  }

  if (verified) {
    return (
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.35)] sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Email verified
        </h1>
        <Alert variant="success" className="mt-5">
          <AlertTitle>Your email address is confirmed</AlertTitle>
          Sign in to continue to your account.
        </Alert>
        <Link
          href={
            returnTo
              ? `/login?returnTo=${encodeURIComponent(returnTo)}`
              : "/login"
          }
          className="mt-5 inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
        >
          Continue to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.35)] sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        Verify your email
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {verificationError
          ? "That verification link is invalid or expired. Request a fresh link below."
          : "Enter your account email and we’ll send a verification link if one is needed."}
      </p>
      {message && (
        <Alert variant="success" className="mt-5">
          <AlertTitle>Request received</AlertTitle>
          {message}
        </Alert>
      )}
      {error && (
        <Alert variant="danger" className="mt-5">
          <AlertTitle>Request not completed</AlertTitle>
          {error}
        </Alert>
      )}
      <form onSubmit={submit} className="mt-6 grid gap-5" aria-busy={pending}>
        <Field id="email" label="Email address" required>
          {(control) => (
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                {...control}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                disabled={pending}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-12 bg-background pl-10"
              />
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
              Sending request…
            </>
          ) : (
            "Resend verification email"
          )}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-bold text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
