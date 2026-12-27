"use client"

import { useState } from "react"
import { CheckCircle2, LoaderCircle, Mail } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

export function EmailVerificationSettings({
  email,
  emailVerified,
  emailDeliveryConfigured,
  id = "email-verification",
}: {
  email: string
  emailVerified: boolean
  emailDeliveryConfigured: boolean
  id?: string
}) {
  const [verified, setVerified] = useState(emailVerified)
  const [pending, setPending] = useState(false)
  const [requested, setRequested] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function sendVerificationEmail() {
    if (pending || verified) return
    setMessage("")
    setError("")
    if (!emailDeliveryConfigured) {
      setError("Email delivery is not configured right now. Please try again later.")
      return
    }
    setPending(true)
    try {
      const callbackURL = new URL(
        "/verify-email?verified=1",
        window.location.origin
      ).toString()
      const result = await authClient.sendVerificationEmail({ email, callbackURL })
      if (result.error) {
        if (result.error.code === "EMAIL_ALREADY_VERIFIED") {
          setVerified(true)
          setMessage("Your email address is already verified.")
          return
        }
        setError(
          result.error.status === 429
            ? "Too many requests. Wait a minute before asking for another email."
            : "We could not send a verification email. Please try again."
        )
        return
      }
      setRequested(true)
      setMessage("Verification email requested. Check your inbox and spam folder, then open the link to confirm your address.")
    } catch {
      setError("We could not reach the account service. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Card id={id} className="scroll-mt-24 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
            <Mail aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold">Email verification</h2>
            <p className="text-sm text-muted-foreground">
              Verification is optional and does not limit account access.
            </p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${verified ? "border-primary/30 bg-secondary text-primary" : "border-border bg-muted/60 text-muted-foreground"}`}>
          {verified ? "Verified" : "Not verified"}
        </span>
      </div>
      {!verified && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">We will send a one-time link to {email}.</p>
          <Button type="button" onClick={sendVerificationEmail} disabled={pending}>
            {pending ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <Mail aria-hidden="true" />}
            {pending ? "Sending email…" : requested ? "Resend verification email" : "Verify email"}
          </Button>
        </div>
      )}
      {message && <p role="status" className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary"><CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </Card>
  )
}
