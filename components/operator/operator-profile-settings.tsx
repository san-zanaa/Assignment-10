"use client"

import { DemoBadge } from "@/components/ui/demo-badge"
import { EmailVerificationSettings } from "@/components/auth/email-verification-settings"
import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { CalendarDays, Mail, MapPin, Phone, UserRound } from "lucide-react"
import { saveOperatorProfile } from "@/app/operator/profile/actions"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { OperatorProfile } from "@/lib/operator-profile"

const dateFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})
function dateText(value: string | null) {
  if (!value) return "Not recorded"
  const parsed = new Date(value)
  return Number.isFinite(parsed.getTime())
    ? dateFormat.format(parsed)
    : "Not recorded"
}

export function OperatorProfileSettings({
  profile,
  avatar,
  email,
  emailVerified,
  emailDeliveryConfigured,
}: {
  profile: OperatorProfile
  avatar: ReactNode
  email: string
  emailVerified: boolean
  emailDeliveryConfigured: boolean
}) {
  const router = useRouter()
  const [savedName, setSavedName] = useState(profile.name)
  const [name, setName] = useState(profile.name)
  const [pending, setPending] = useState(false)
  const [fieldError, setFieldError] = useState("")
  const [feedback, setFeedback] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const submitting = useRef(false)

  function cancel() {
    setName(savedName)
    setFieldError("")
    setFeedback(null)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const nextName = name.trim()
    setFieldError("")
    setFeedback(null)
    if (nextName.length < 2 || nextName.length > 100) {
      setFieldError("Enter a name between 2 and 100 characters.")
      return
    }
    if (nextName === savedName) {
      setFeedback({
        success: true,
        message: "Your profile is already up to date.",
      })
      return
    }
    submitting.current = true
    setPending(true)
    try {
      const result = await saveOperatorProfile(nextName)
      setFeedback(result)
      if (result.success) {
        setName(result.profile.name)
        setSavedName(result.profile.name)
        router.refresh()
      }
    } catch {
      setFeedback({
        success: false,
        message: "The Operator profile service is unavailable. Try again.",
      })
    } finally {
      setPending(false)
      submitting.current = false
    }
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        {avatar}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-wide text-primary uppercase">
            Operator account
          </p>
          <h1 className="mt-1 text-2xl font-extrabold break-words sm:text-3xl">
            Operator profile
          </h1>
          <p className="mt-1 font-semibold break-words">
            {savedName || "Name not recorded"}
            <DemoBadge record={profile} />
          </p>
          <p className="mt-1 text-sm break-all text-muted-foreground">
            {profile.email || "Email not recorded"}
          </p>
        </div>
        <Badge
          variant={
            profile.status === "ACTIVE"
              ? "success"
              : profile.status === "BANNED"
                ? "danger"
                : "neutral"
          }
        >
          {profile.status === "ACTIVE"
            ? "Active"
            : profile.status === "BANNED"
              ? "Restricted"
              : "Inactive"}
        </Badge>
      </section>
      <EmailVerificationSettings email={email} emailVerified={emailVerified} emailDeliveryConfigured={emailDeliveryConfigured} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card className="min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-extrabold">Personal information</h2>
              <p className="text-sm text-muted-foreground">
                Update your account display name.
              </p>
            </div>
          </div>
          <form noValidate onSubmit={save} className="mt-5 space-y-4">
            <Field
              id="operator-profile-name"
              label="Full name"
              required
              error={fieldError}
            >
              {(control) => (
                <Input
                  {...control}
                  name="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setFieldError("")
                    setFeedback(null)
                  }}
                  autoComplete="name"
                  minLength={2}
                  maxLength={100}
                  disabled={pending}
                />
              )}
            </Field>
            {feedback && (
              <Alert variant={feedback.success ? "success" : "danger"}>
                {feedback.message}
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={pending} aria-busy={pending}>
                {pending ? "Saving profile…" : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending || name === savedName}
                onClick={cancel}
              >
                Cancel
              </Button>
            </div>
          </form>
          <dl className="mt-6 grid gap-3 border-t pt-5 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Mail aria-hidden="true" className="size-4" /> Email address
              </dt>
              <dd className="mt-1 text-sm font-bold break-all">
                {profile.email || "Not recorded"}
              </dd>
            </div>
            <div className="min-w-0 rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-4" /> Account
                created
              </dt>
              <dd className="mt-1 text-sm font-bold">
                {dateText(profile.createdAt)}
              </dd>
            </div>
          </dl>
        </Card>
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="font-extrabold">Account details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Operational account information.
          </p>
          <dl className="mt-5 grid gap-3">
            <div className="min-w-0 rounded-lg border p-3">
              <dt className="text-xs font-semibold text-muted-foreground">
                Operator ID
              </dt>
              <dd className="mt-1 font-mono text-xs break-all">
                {profile.id || "Not recorded"}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs font-semibold text-muted-foreground">
                Role
              </dt>
              <dd className="mt-1 text-sm font-semibold">Operator</dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Phone aria-hidden="true" className="size-4" /> Phone number
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {profile.phone || "Not recorded on the Operator profile"}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <MapPin aria-hidden="true" className="size-4" /> Assigned
                service area
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {profile.serviceArea?.name ||
                  "Not configured for Operator accounts"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            Profile photo upload is currently unavailable.
          </p>
        </Card>
      </div>
    </div>
  )
}
