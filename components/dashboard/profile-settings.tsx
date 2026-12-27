"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { EmailVerificationSettings } from "@/components/auth/email-verification-settings"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { authClient } from "@/lib/auth-client"
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy"
import { DemoBadge } from "@/components/ui/demo-badge"

type Profile = {
  isDemo?: boolean
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  createdAt: string
}

type AuthError = { code?: string; message?: string; status?: number }
type PasswordFieldErrors = { current?: string; next?: string; confirm?: string }

const dateFormat = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
})

function formattedDate(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? "Not available"
    : dateFormat.format(parsed)
}

function passwordError(error: AuthError) {
  if (error.code === "INVALID_PASSWORD")
    return "The current password you entered is not correct."
  if (error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND")
    return "This account does not have an email and password sign-in."
  if (error.status === 429 || error.code === "TOO_MANY_ATTEMPTS")
    return "Too many attempts. Wait a moment, then try again."
  return "We could not change your password. Check your details and try again."
}

function VisibilityButton({
  visible,
  onClick,
  label,
}: {
  visible: boolean
  onClick: () => void
  label: string
}) {
  const Icon = visible ? EyeOff : Eye
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
      className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  error,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  visible: boolean
  onToggle: () => void
  autoComplete: string
  error?: string
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-bold" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pr-12"
        />
        <VisibilityButton visible={visible} onClick={onToggle} label={label} />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function ProfileSettings({
  profile,
  emailDeliveryConfigured,
}: {
  profile: Profile
  emailDeliveryConfigured: boolean
}) {
  const router = useRouter()
  const [name, setName] = useState(profile.name)
  const [savedName, setSavedName] = useState(profile.name)
  const [profilePending, setProfilePending] = useState(false)
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  })
  const [passwordPending, setPasswordPending] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null)
  const [passwordErrorMessage, setPasswordErrorMessage] = useState<
    string | null
  >(null)
  const [passwordFieldErrors, setPasswordFieldErrors] =
    useState<PasswordFieldErrors>({})
  const initials =
    savedName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "C"

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (profilePending) return
    const nextName = name.trim()
    setProfileMessage(null)
    setProfileError(null)
    if (nextName.length < 2 || nextName.length > 80) {
      setProfileError("Enter a name between 2 and 80 characters.")
      return
    }
    if (nextName === savedName) {
      setProfileMessage("Your profile is already up to date.")
      return
    }

    setProfilePending(true)
    try {
      const { error } = await authClient.updateUser({ name: nextName })
      if (error) {
        setProfileError("We could not save your name. Please try again.")
        return
      }
      setName(nextName)
      setSavedName(nextName)
      setProfileMessage("Your profile was updated.")
      router.refresh()
    } catch {
      setProfileError(
        "We could not reach the account service. Please try again."
      )
    } finally {
      setProfilePending(false)
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordPending) return
    setPasswordMessage(null)
    setPasswordErrorMessage(null)
    const fieldErrors: PasswordFieldErrors = {}
    if (!currentPassword) {
      fieldErrors.current = "Enter your current password."
    }
    if (
      newPassword.length < MIN_PASSWORD_LENGTH ||
      newPassword.length > MAX_PASSWORD_LENGTH
    ) {
      fieldErrors.next = `Use a new password between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`
    } else if (newPassword === currentPassword) {
      fieldErrors.next = "Choose a password different from your current one."
    }
    if (confirmPassword !== newPassword) {
      fieldErrors.confirm = "The new password and confirmation do not match."
    }
    setPasswordFieldErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) {
      return
    }

    setPasswordPending(true)
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      })
      if (error) {
        setPasswordErrorMessage(passwordError(error as AuthError))
        return
      }
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setPasswordMessage(
        "Your password was changed. Your current session remains active."
      )
    } catch {
      setPasswordErrorMessage(
        "We could not reach the account service. Please try again."
      )
    } finally {
      setPasswordPending(false)
    }
  }

  const profileImage = profile.image?.trim() || null

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        {profileImage ? (
          <Image
            src={profileImage}
            alt={`${savedName}'s profile`}
            width={72}
            height={72}
            unoptimized
            className="size-16 rounded-full border object-cover sm:size-18"
          />
        ) : (
          <span
            aria-label={`${savedName}'s initials`}
            className="grid size-16 shrink-0 place-items-center rounded-full bg-secondary text-xl font-extrabold text-primary sm:size-18"
          >
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-wide text-primary uppercase">
            Customer account
          </p>
          <h1 className="mt-1 text-2xl font-extrabold break-words sm:text-3xl">
            Profile &amp; account settings
          </h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {profile.email}
            <DemoBadge record={profile} />
          </p>
        </div>
        <span className="rounded-lg border border-leaf/20 bg-secondary px-3 py-2 text-sm font-bold text-secondary-foreground">
          Customer
        </span>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(19rem,0.9fr)]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold">Personal information</h2>
              <p className="text-sm text-muted-foreground">
                Update the name shown on your account.
              </p>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Mail aria-hidden="true" className="size-3.5" /> Email address
              </dt>
              <dd className="mt-1 text-sm font-bold break-all">
                {profile.email}
              </dd>
              <p className="mt-1 text-xs text-muted-foreground">
                Email changes require a separate verified account flow.
              </p>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-3.5" /> Account
                created
              </dt>
              <dd className="mt-1 text-sm font-bold">
                {formattedDate(profile.createdAt)}
              </dd>
            </div>
          </dl>

          <form className="mt-5 space-y-4" onSubmit={updateProfile}>
            <div className="space-y-2">
              <label className="text-sm font-bold" htmlFor="profile-name">
                Full name
              </label>
              <Input
                id="profile-name"
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                maxLength={80}
                required
                aria-invalid={Boolean(profileError)}
                aria-describedby={
                  profileError ? "profile-name-error" : undefined
                }
              />
              {profileError && (
                <p
                  id="profile-name-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {profileError}
                </p>
              )}
            </div>
            {profileMessage && (
              <p
                role="status"
                className="flex items-center gap-2 text-sm font-semibold text-primary"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                {profileMessage}
              </p>
            )}
            <Button type="submit" disabled={profilePending}>
              {profilePending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <UserRound aria-hidden="true" />
              )}
              {profilePending ? "Saving profile…" : "Save changes"}
            </Button>
          </form>
        </Card>

        <div className="space-y-5">
          <EmailVerificationSettings email={profile.email} emailVerified={profile.emailVerified} emailDeliveryConfigured={emailDeliveryConfigured} />

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
                <Phone aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold">Additional details</h2>
                <p className="text-sm text-muted-foreground">
                  Fields available on your account
                </p>
              </div>
            </div>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-lg border p-3">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Phone aria-hidden="true" className="size-3.5" /> Phone number
                </dt>
                <dd className="mt-1 text-sm font-semibold">
                  Not stored on the account profile
                </dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <MapPin aria-hidden="true" className="size-3.5" /> Address
                </dt>
                <dd className="mt-1 text-sm font-semibold">
                  Pickup addresses are stored with individual requests
                </dd>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2 xl:col-span-1">
                Profile image upload is not configured. An existing account
                image is shown above when one is available.
              </p>
            </dl>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-secondary text-primary">
                <LockKeyhole aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold">Change password</h2>
                <p className="text-sm text-muted-foreground">
                  Confirm your current password to continue.
                </p>
              </div>
            </div>
            <form className="mt-5 space-y-4" onSubmit={changePassword}>
              <PasswordField
                id="current-password"
                label="Current password"
                value={currentPassword}
                onChange={setCurrentPassword}
                visible={visiblePasswords.current}
                onToggle={() =>
                  setVisiblePasswords((state) => ({
                    ...state,
                    current: !state.current,
                  }))
                }
                autoComplete="current-password"
                error={passwordFieldErrors.current}
              />
              <PasswordField
                id="new-password"
                label="New password"
                value={newPassword}
                onChange={setNewPassword}
                visible={visiblePasswords.next}
                onToggle={() =>
                  setVisiblePasswords((state) => ({
                    ...state,
                    next: !state.next,
                  }))
                }
                autoComplete="new-password"
                error={passwordFieldErrors.next}
              />
              <PasswordField
                id="confirm-password"
                label="Confirm new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                visible={visiblePasswords.confirm}
                onToggle={() =>
                  setVisiblePasswords((state) => ({
                    ...state,
                    confirm: !state.confirm,
                  }))
                }
                autoComplete="new-password"
                error={passwordFieldErrors.confirm}
              />
              {passwordErrorMessage && (
                <Alert variant="danger">
                  <AlertTitle>Password was not changed</AlertTitle>
                  <p>{passwordErrorMessage}</p>
                </Alert>
              )}
              {passwordMessage && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                  {passwordMessage}
                </p>
              )}
              <Button type="submit" disabled={passwordPending}>
                {passwordPending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <KeyRound aria-hidden="true" />
                )}
                {passwordPending ? "Changing password…" : "Change password"}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <h2 className="font-extrabold">Account access</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign out of this customer account on this device.
          </p>
        </div>
        <SignOutButton />
      </Card>
    </div>
  )
}
