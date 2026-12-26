"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  LockKeyhole,
  Mail,
} from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { getAuthenticatedRole } from "@/app/actions/auth"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button"

type FieldErrors = { email?: string; password?: string }

type SignInError = { code?: unknown; status?: unknown }

function mapSignInError(error: unknown): string {
  const details =
    typeof error === "object" && error !== null ? (error as SignInError) : {}
  const code = typeof details.code === "string" ? details.code : undefined
  const status =
    typeof details.status === "number" && Number.isFinite(details.status)
      ? details.status
      : undefined

  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_PASSWORD":
    case "USER_NOT_FOUND":
      return "That email and password combination is not correct. Check your details and try again."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "EMAIL_PASSWORD_DISABLED":
      return "Email and password sign-in is not enabled on the server."
    case "EMAIL_NOT_VERIFIED":
      return "Verify your email address before signing in. You can request another verification email below."
    case "TOO_MANY_ATTEMPTS":
    case "RATE_LIMIT":
      return "Too many attempts. Please wait a moment and try again."
    default:
      if (status === 401) {
        return "That email and password combination is not correct. Check your details and try again."
      }
      if (status === 429) {
        return "Too many attempts. Please wait a moment and try again."
      }
      if (status !== undefined && status >= 500) {
        return "Something went wrong on our side. Please try again in a moment."
      }
      return "Sign-in failed. Please try again."
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignInForm({
  returnTo,
  googleEnabled = false,
  googleError = false,
  passwordResetSuccess = false,
}: {
  returnTo?: string
  googleEnabled?: boolean
  googleError?: boolean
  passwordResetSuccess?: boolean
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(
    googleError
      ? "Google sign-in did not complete. Please try again or use your email and password."
      : null
  )
  const [verificationRequired, setVerificationRequired] = useState(false)
  const [pending, setPending] = useState(false)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (formError) errorRef.current?.focus()
  }, [formError])

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    const trimmed = email.trim()
    if (!trimmed) next.email = "Enter your email address."
    else if (!EMAIL_PATTERN.test(trimmed))
      next.email = "Enter a valid email address."
    if (!password) next.password = "Enter your password."
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const next = validate()
    setErrors(next)
    setFormError(null)
    setVerificationRequired(false)
    if (next.email || next.password) {
      event.currentTarget
        .querySelector<HTMLInputElement>(next.email ? "#email" : "#password")
        ?.focus()
      return
    }

    setPending(true)
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
        callbackURL: new URL(
          "/verify-email?verified=1",
          window.location.origin
        ).toString(),
      })
      if (error) {
        setFormError(mapSignInError(error))
        setVerificationRequired(error.code === "EMAIL_NOT_VERIFIED")
        return
      }
      const session = await authClient.getSession()
      if (session.error || !session.data?.user || !session.data.session) {
        setFormError(
          "We could not confirm your session. Please try signing in again."
        )
        return
      }

      // Load the dashboard with the newly issued session cookie. The role is
      // read back from the trusted server session, never from the form, and a
      // stored role that is not a known platform role is refused here instead
      // of being redirected to a dashboard. The dashboard independently
      // verifies the user's role through the server-side RoleGate.
      const role = await getAuthenticatedRole()
      if (!role) {
        setFormError(
          "This account does not have a valid role, so it cannot sign in. Contact an administrator for help."
        )
        return
      }
      window.location.replace(
        role === "customer" && returnTo ? returnTo : ROLE_DASHBOARD[role]
      )
    } catch {
      setFormError(
        "We could not reach the sign-in service. Check your connection and try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full max-w-md animate-in duration-500 ease-out fade-in-0 slide-in-from-bottom-3 motion-reduce:animate-none">
      <span
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-xl bg-secondary text-primary sm:size-14"
      >
        <Leaf className="size-6" />
      </span>
      <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Welcome back
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
        Sign in to your EcoCycle account to continue.
      </p>

      {passwordResetSuccess && (
        <Alert variant="success" className="mt-5">
          <AlertTitle>Password updated</AlertTitle>
          Sign in with your new password.
        </Alert>
      )}

      {formError && (
        <div ref={errorRef} tabIndex={-1} className="mt-5 outline-none">
          <Alert variant="danger">
            <AlertTitle>Sign-in failed</AlertTitle>
            {formError}
            {verificationRequired && (
              <p className="mt-2">
                <Link
                  href="/verify-email"
                  className="font-bold underline underline-offset-4"
                >
                  Resend verification email
                </Link>
              </p>
            )}
          </Alert>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={pending}
        className="mt-7 grid gap-5"
      >
        <Field id="email" label="Email address" required error={errors.email}>
          {(control) => (
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                {...control}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="min-h-12 bg-background pl-10 transition-colors hover:border-primary"
                value={email}
                disabled={pending}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (errors.email)
                    setErrors((prev) => ({ ...prev, email: undefined }))
                }}
              />
            </div>
          )}
        </Field>

        <Field id="password" label="Password" required error={errors.password}>
          {(control) => (
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                {...control}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="min-h-12 bg-background pr-12 pl-10 transition-colors hover:border-primary"
                value={password}
                disabled={pending}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (errors.password)
                    setErrors((prev) => ({ ...prev, password: undefined }))
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={pending}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-1 right-1 grid w-10 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4.5" />
                ) : (
                  <Eye aria-hidden="true" className="size-4.5" />
                )}
              </button>
            </div>
          )}
        </Field>

        <div className="-mt-2 text-right">
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <label className="flex min-h-8 w-fit cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={rememberMe}
            disabled={pending}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="size-4.5 accent-primary"
          />
          Remember me
        </label>

        <Button
          type="submit"
          size="lg"
          className="group min-h-13 w-full shadow-sm motion-safe:transition-[transform,background-color] motion-safe:hover:-translate-y-0.5"
          disabled={pending}
        >
          {pending ? (
            <>
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
              Signing in…
            </>
          ) : (
            <>
              Sign in{" "}
              <ArrowRight
                aria-hidden="true"
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
              />
            </>
          )}
        </Button>
      </form>

      {googleEnabled && (
        <div className="mt-5 grid gap-4">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or continue with
            <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleSignInButton
            returnTo={returnTo}
            errorCallbackURL="/login?error=google"
          />
        </div>
      )}

      <p className="mt-7 border-t pt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href={
            returnTo
              ? `/register?returnTo=${encodeURIComponent(returnTo)}`
              : "/register"
          }
          className="font-bold text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  )
}
