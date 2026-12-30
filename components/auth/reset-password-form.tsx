"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  isValidPassword,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  PASSWORD_POLICY_MESSAGE,
} from "@/lib/password-policy"

export function ResetPasswordForm({
  token,
  invalidLink = false,
}: {
  token?: string
  invalidLink?: boolean
}) {
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(
    invalidLink || !token
      ? "This reset link is invalid or has expired. Request a new one to continue."
      : null
  )
  const [complete, setComplete] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !token) return
    if (!isValidPassword(password)) {
      setError(PASSWORD_POLICY_MESSAGE)
      return
    }
    if (password !== confirmation) {
      setError("The passwords do not match.")
      return
    }

    setPending(true)
    setError(null)
    try {
      const result = await authClient.resetPassword({
        token,
        newPassword: password,
      })
      if (result.error) {
        toast(
          result.error.code === "INVALID_TOKEN"
            ? "This reset link is invalid, expired, or already used. Request a new one to continue."
            : result.error.status === 429
              ? "Too many attempts. Wait a moment and try again."
              : "We could not update the password. Check the requirements and try again.",
          "error"
        )
        return
      }
      setComplete(true)
      toast("Password updated. You can now sign in.", "success")
    } catch {
      toast("We could not reach the account service. Please try again.", "error")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-40px_rgba(23,59,42,0.35)] sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        Choose a new password
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Use {MIN_PASSWORD_LENGTH} to {MAX_PASSWORD_LENGTH} characters.
      </p>
      {complete ? (
        <>
          <Alert variant="success" className="mt-5">
            <AlertTitle>Password updated</AlertTitle>
            You can now sign in with your new password. Other active sessions
            have been signed out.
          </Alert>
          <Link
            href="/login?reset=success"
            className="mt-5 inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
          >
            Continue to sign in
          </Link>
        </>
      ) : error && (invalidLink || !token) ? (
        <>
          <Alert variant="danger" className="mt-5">
            <AlertTitle>Reset link unavailable</AlertTitle>
            {error}
          </Alert>
          <Link
            href="/forgot-password"
            className="mt-5 inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline"
          >
            Request a new reset link
          </Link>
        </>
      ) : (
        <>
          <form
            onSubmit={submit}
            className="mt-6 grid gap-5"
            aria-busy={pending}
          >
            <Field
              id="new-password"
              label="New password"
              required
              error={error === PASSWORD_POLICY_MESSAGE ? error : undefined}
              hint={`${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} characters.`}
            >
              {(control) => (
                <Input
                  {...control}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  disabled={pending}
                  onChange={(event) => setPassword(event.target.value)}
                />
              )}
            </Field>
            <Field id="confirm-password" label="Confirm new password" required error={error === "The passwords do not match." ? error : undefined}>
              {(control) => (
                <Input
                  {...control}
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  disabled={pending}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              )}
            </Field>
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
                  Updating password…
                </>
              ) : (
                "Update password"
              )}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
