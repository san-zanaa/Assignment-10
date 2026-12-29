"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { Eye, EyeOff, Leaf, Loader2, UserPlus } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { getAuthenticatedRole } from "@/app/actions/auth"
import { ROLE_DASHBOARD } from "@/lib/roles"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button"
import {
  isValidPassword,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy"

type FieldErrors = {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

type SignUpError = { code?: string; message?: string; status?: number }

function mapSignUpError(error: SignUpError): string {
  switch (error.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in instead."
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_POLICY":
      return PASSWORD_POLICY_MESSAGE
    case "PASSWORD_TOO_LONG":
      return "That password is too long. Please use fewer characters."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "INVALID_PASSWORD":
      return "Enter a password."
    case "EMAIL_PASSWORD_SIGN_UP_DISABLED":
      return "Account creation is not enabled on the server."
    case "TOO_MANY_ATTEMPTS":
    case "RATE_LIMIT":
      return "Too many attempts. Please wait a moment and try again."
    default:
      if (error.status === 429) {
        return "Too many attempts. Please wait a moment and try again."
      }
      if (error.status && error.status >= 500) {
        return "Something went wrong on our side. Please try again in a moment."
      }
      return "Account creation could not be confirmed. Check your details and try again."
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export function SignUpForm({
  returnTo,
  googleEnabled = false,
  googleError = false,
}: {
  returnTo?: string
  googleEnabled?: boolean
  googleError?: boolean
}) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(
    googleError
      ? "Google sign-in did not complete. Please try again or use email and password."
      : null
  )
  const [pending, setPending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const errorRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const focusInvalidField = useRef(false)

  useEffect(() => {
    if (formError) errorRef.current?.focus()
  }, [formError])

  useEffect(() => {
    if (!focusInvalidField.current) return
    focusInvalidField.current = false
    // Wait until Field has rendered the error and linked it with aria-describedby.
    formRef.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
  }, [errors])

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    const trimmedName = name.trim()
    if (!trimmedName) next.name = "Enter your full name."
    else if (trimmedName.length < 2) next.name = "Enter at least 2 characters."
    const trimmedEmail = email.trim()
    if (!trimmedEmail) next.email = "Enter your email address."
    else if (!EMAIL_PATTERN.test(trimmedEmail))
      next.email = "Enter a valid email address."
    if (!password) next.password = "Enter a password."
    else if (!isValidPassword(password))
      next.password = PASSWORD_POLICY_MESSAGE
    if (!confirmPassword) next.confirmPassword = "Confirm your password."
    else if (confirmPassword !== password)
      next.confirmPassword = "Passwords do not match."
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const next = validate()
    focusInvalidField.current = Object.keys(next).length > 0
    setErrors(next)
    setFormError(null)
    if (focusInvalidField.current) return

    setPending(true)
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      if (error) {
        setFormError(mapSignUpError(error as SignUpError))
        return
      }
      let destination: string | null = null
      try {
        const session = await authClient.getSession()
        if (!session.error && session.data?.session && session.data.user) {
          const role = await getAuthenticatedRole()
          if (role)
            destination =
              role === "customer" && returnTo
                ? returnTo
                : ROLE_DASHBOARD[role]
        }
      } catch {
        // Account creation succeeded; the login link below is the safe fallback.
      }
      if (destination) {
        window.location.replace(destination)
        return
      }
      setSubmitted(true)
    } catch {
      setFormError(
        "We could not reach the account service. Check your connection and try again."
      )
    } finally {
      setPending(false)
    }
  }

  if (submitted) {
    return (
      <div className="w-full rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.45)] sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Registration received</h1>
        <Alert variant="success" className="mt-5">
          <AlertTitle>Continue to sign in</AlertTitle>
          If your details can be registered, you can sign in now. Email verification is optional and can be completed later in account settings.
        </Alert>
        <Link
          href={returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : "/login"}
          className="mt-5 inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
        >
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="animate-in duration-500 ease-out fade-in-0 slide-in-from-bottom-3 motion-reduce:animate-none">
      <div className="rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.45)] sm:p-8">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-xl bg-secondary text-primary"
        >
          <Leaf className="size-6" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Join to request pickups, follow your collections and review your
          recycling results.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Email verification is optional. You can verify your email later in account settings.
        </p>

        {formError && (
          <div ref={errorRef} tabIndex={-1} className="mt-5 outline-none">
            <Alert variant="danger">
              <AlertTitle>Registration failed</AlertTitle>
              {formError}
            </Alert>
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 grid gap-4">
          <Field id="name" label="Full name" required error={errors.name}>
            {(control) => (
              <Input
                {...control}
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                disabled={pending}
                onChange={(event) => {
                  setName(event.target.value)
                  if (errors.name)
                    setErrors((prev) => ({ ...prev, name: undefined }))
                }}
              />
            )}
          </Field>

          <Field id="email" label="Email address" required error={errors.email}>
            {(control) => (
              <Input
                {...control}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                disabled={pending}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (errors.email)
                    setErrors((prev) => ({ ...prev, email: undefined }))
                }}
              />
            )}
          </Field>

          <Field
            id="password"
            label="Password"
            required
            hint={`${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} characters.`}
            error={errors.password}
          >
            {(control) => (
              <div className="relative">
                <Input
                  {...control}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  className="pr-11"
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
                  aria-label={
                    showPassword ? "Hide passwords" : "Show passwords"
                  }
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground"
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

          <Field
            id="confirm-password"
            label="Confirm password"
            required
            error={errors.confirmPassword}
          >
            {(control) => (
              <Input
                {...control}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={confirmPassword}
                disabled={pending}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  if (errors.confirmPassword)
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: undefined,
                    }))
                }}
              />
            )}
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? (
              <>
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
                Creating account…
              </>
            ) : (
              <>
                <UserPlus aria-hidden="true" />
                Create account
              </>
            )}
          </Button>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            By creating an account, you agree to our{" "}
            <Link
              href="/terms"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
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
              errorCallbackURL="/register?error=google"
            />
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={
              returnTo
                ? `/login?returnTo=${encodeURIComponent(returnTo)}`
                : "/login"
            }
            className="font-bold text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
