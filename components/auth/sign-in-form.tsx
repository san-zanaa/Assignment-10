"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Leaf, Loader2, LogIn } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { readRole, ROLE_DASHBOARD } from "@/lib/roles"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type FieldErrors = { email?: string; password?: string }

type SignInError = { code?: string; message?: string; status?: number }

function mapSignInError(error: SignInError): string {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password combination is not correct. Check your details and try again."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "EMAIL_PASSWORD_DISABLED":
      return "Email and password sign-in is not enabled on the server."
    case "TOO_MANY_ATTEMPTS":
    case "RATE_LIMIT":
      return "Too many attempts. Please wait a moment and try again."
    default:
      if (error.status && error.status >= 500) {
        return "Something went wrong on our side. Please try again in a moment."
      }
      return error.message || "Sign-in failed. Please try again."
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignInForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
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
    if (Object.keys(next).length > 0) return

    setPending(true)
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      })
      if (error) {
        setFormError(mapSignInError(error as SignInError))
        return
      }
      // The role is read back from the server session, never from the form.
      const session = await authClient.getSession()
      const role = readRole(session.data?.user)
      router.replace(ROLE_DASHBOARD[role])
      router.refresh()
    } catch {
      setFormError(
        "We could not reach the sign-in service. Check your connection and try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-3 duration-500 ease-out motion-reduce:animate-none">
      <div className="rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.45)] sm:p-8">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-xl bg-secondary text-primary"
        >
          <Leaf className="size-6" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to request pickups, follow your collections and review your
          recycling results.
        </p>

        {formError && (
          <div
            ref={errorRef}
            tabIndex={-1}
            className="mt-5 outline-none"
          >
            <Alert variant="danger">
              <AlertTitle>Sign-in failed</AlertTitle>
              {formError}
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-4">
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
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
                }}
              />
            )}
          </Field>

          <Field
            id="password"
            label="Password"
            required
            error={errors.password}
          >
            {(control) => (
              <div className="relative">
                <Input
                  {...control}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
                    showPassword ? "Hide password" : "Show password"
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

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={rememberMe}
              disabled={pending}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="size-4 accent-primary"
            />
            Remember me
          </label>

          <Button
            type="submit"
            size="lg"
            className="w-full"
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
                <LogIn aria-hidden="true" />
                Sign in
              </>
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-bold text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
