"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState, type FormEvent } from "react"
import { Bell, CheckCircle2, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Monitor, Moon, Sun, UserRound, Workflow } from "lucide-react"
import { revokeAdminOtherSessions } from "@/app/admin/settings/actions"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { EmailVerificationSettings } from "@/components/auth/email-verification-settings"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { authClient } from "@/lib/auth-client"
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy"

type Profile = { name: string; email: string; emailVerified: boolean; image: string | null; createdAt: string }
type SessionSummary = { id: string; createdAt: string; expiresAt: string; userAgent: string; current: boolean }
type AuthError = { code?: string; message?: string; status?: number }
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })
function dateText(value: string) { const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? "Not available" : date.format(parsed) }
function passwordErrorText(error: AuthError) {
  if (error.code === "INVALID_PASSWORD") return "The current password you entered is incorrect."
  if (error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND") return "This account does not have an email and password sign-in."
  if (error.status === 429 || error.code === "TOO_MANY_ATTEMPTS") return "Too many attempts. Wait a moment and try again."
  if (error.status === 401 || error.status === 403) return "Your session is no longer authorized. Please sign in again."
  if (error.status && error.status >= 500) return "Better Auth could not update the password. Please retry."
  return "The password could not be changed. Check the values and try again."
}

function PasswordInput({ id, label, value, onChange, visible, onToggle, autoComplete }: { id: string; label: string; value: string; onChange: (value: string) => void; visible: boolean; onToggle: () => void; autoComplete: string }) {
  return <label className="block space-y-2 text-sm font-bold" htmlFor={id}>{label}<span className="relative block"><Input id={id} type={visible ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} required className="pr-11" /><button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={onToggle} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring">{visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}</button></span></label>
}

function AppearanceSettings() {
  const { theme, setTheme } = useTheme()
  const options = [{ value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon }, { value: "system", label: "System", icon: Monitor }] as const
  return <div className="mt-4 grid gap-2 sm:grid-cols-3" role="group" aria-label="Appearance theme">{options.map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring ${theme === value ? "border-primary bg-secondary text-primary" : "bg-card hover:bg-muted"}`}><Icon aria-hidden="true" className="size-4" />{label}</button>)}</div>
}

export function AdminSettings({ profile, emailDeliveryConfigured, sessions, sessionsAvailable, sessionsIssue }: { profile: Profile; emailDeliveryConfigured: boolean; sessions: SessionSummary[]; sessionsAvailable: boolean; sessionsIssue: string }) {
  const router = useRouter()
  const [name, setName] = useState(profile.name)
  const [savedName, setSavedName] = useState(profile.name)
  const [profilePending, setProfilePending] = useState(false)
  const [profileError, setProfileError] = useState("")
  const [profileMessage, setProfileMessage] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false })
  const [passwordPending, setPasswordPending] = useState(false)
  const [passwordError, setPasswordError] = useState("")
  const [passwordMessage, setPasswordMessage] = useState("")
  const [sessionsPending, setSessionsPending] = useState(false)
  const [sessionMessage, setSessionMessage] = useState("")
  const [sessionError, setSessionError] = useState("")
  const dirty = name.trim() !== savedName
  const initials = savedName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "A"

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (profilePending) return
    setProfileMessage(""); setProfileError("")
    const nextName = name.trim()
    if (nextName.length < 2 || nextName.length > 100) { setProfileError("Enter a name between 2 and 100 characters."); return }
    if (nextName === savedName) { setProfileMessage("Your profile is already up to date."); return }
    setProfilePending(true)
    try {
      const { error } = await authClient.updateUser({ name: nextName })
      if (error) { setProfileError(error.status === 401 || error.status === 403 ? "Your session is no longer authorized. Please sign in again." : "Better Auth could not save the profile. Please try again."); return }
      setSavedName(nextName); setName(nextName); setProfileMessage("Admin profile updated."); router.refresh()
    } catch { setProfileError("Could not reach Better Auth. Check the connection and retry.") } finally { setProfilePending(false) }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordPending) return
    setPasswordMessage(""); setPasswordError("")
    if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > MAX_PASSWORD_LENGTH) { setPasswordError(`Use a new password between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`); return }
    if (newPassword === currentPassword) { setPasswordError("Choose a password different from your current password."); return }
    if (newPassword !== confirmPassword) { setPasswordError("The new password and confirmation do not match."); return }
    setPasswordPending(true)
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false })
      if (error) { setPasswordError(passwordErrorText(error as AuthError)); return }
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setPasswordMessage("Password changed. This session remains active.")
    } catch { setPasswordError("Could not reach Better Auth. Check the connection and retry.") } finally { setPasswordPending(false) }
  }

  async function revokeOtherSessions() {
    if (sessionsPending || !window.confirm("Sign out all other active sessions? This current session will stay active.")) return
    setSessionError(""); setSessionMessage(""); setSessionsPending(true)
    try {
      const result = await revokeAdminOtherSessions()
      if (!result.success) { setSessionError(result.message); return }
      setSessionMessage(result.message); router.refresh()
    } catch { setSessionError("Other sessions could not be revoked. Please try again.") } finally { setSessionsPending(false) }
  }

  const sections = [{ id: "profile", label: "Admin profile" }, { id: "email-verification", label: "Email verification" }, { id: "security", label: "Account security" }, { id: "platform", label: "Platform information" }, { id: "notifications", label: "Notifications" }, { id: "services", label: "Service configuration" }, { id: "appearance", label: "Appearance" }]
  return <div className="space-y-5">
    <section className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:p-7">{profile.image ? <Image src={profile.image} alt={`${savedName} profile image`} width={72} height={72} unoptimized className="size-16 rounded-full border object-cover" /> : <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-secondary text-xl font-extrabold text-primary">{initials}</span>}<div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-primary">Admin account</p><h1 className="mt-1 break-words text-2xl font-extrabold sm:text-3xl">Settings</h1><p className="mt-1 break-all text-sm text-muted-foreground">{profile.email}</p></div><span className="rounded-lg border bg-secondary px-3 py-2 text-sm font-bold">Administrator</span></section>
    <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]"><Card className="h-fit p-3 lg:sticky lg:top-24"><nav aria-label="Settings sections"><ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">{sections.map((section) => <li key={section.id}><a className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring" href={`#${section.id}`}>{section.label}</a></li>)}</ul></nav><div className="mt-3 border-t pt-3"><SignOutButton className="w-full" label="Sign out" /></div></Card>
      <div className="min-w-0 space-y-5">
        <Card id="profile" className="scroll-mt-24 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-extrabold"><UserRound aria-hidden="true" className="size-5 text-primary" />Admin profile</h2><p className="mt-1 text-sm text-muted-foreground">Update the name shown throughout your account.</p><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/50 p-3"><dt className="text-xs font-semibold text-muted-foreground">Email address</dt><dd className="mt-1 break-all text-sm font-bold">{profile.email}</dd><p className="mt-1 text-xs text-muted-foreground">Email is managed by the authentication service.</p></div><div className="rounded-lg bg-muted/50 p-3"><dt className="text-xs font-semibold text-muted-foreground">Account created</dt><dd className="mt-1 text-sm font-bold">{dateText(profile.createdAt)}</dd></div></dl><form className="mt-4 space-y-3" onSubmit={saveProfile}><label htmlFor="admin-settings-name" className="block space-y-2 text-sm font-bold">Full name<Input id="admin-settings-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoComplete="name" required aria-invalid={Boolean(profileError)} /></label>{profileError && <p role="alert" className="text-sm text-destructive">{profileError}</p>}{profileMessage && <p role="status" className="flex items-center gap-2 text-sm font-semibold text-primary"><CheckCircle2 aria-hidden="true" className="size-4" />{profileMessage}</p>}<Button type="submit" disabled={profilePending || !dirty}>{profilePending ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <UserRound aria-hidden="true" />}{profilePending ? "Saving…" : "Save profile"}</Button>{dirty && <span className="ml-3 text-xs text-muted-foreground">Unsaved changes</span>}</form><p className="mt-3 text-xs text-muted-foreground">Phone number and profile image upload are not supported by the current account settings. An existing account image is displayed when available.</p></Card>
        <EmailVerificationSettings email={profile.email} emailVerified={profile.emailVerified} emailDeliveryConfigured={emailDeliveryConfigured} />
        <Card id="security" className="scroll-mt-24 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-extrabold"><LockKeyhole aria-hidden="true" className="size-5 text-primary" />Account security</h2><p className="mt-1 text-sm text-muted-foreground">Password changes use the existing authentication service and verify your current password.</p><form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={changePassword}><PasswordInput id="admin-current-password" label="Current password" value={currentPassword} onChange={setCurrentPassword} visible={visible.current} onToggle={() => setVisible((state) => ({ ...state, current: !state.current }))} autoComplete="current-password" /><PasswordInput id="admin-new-password" label="New password" value={newPassword} onChange={setNewPassword} visible={visible.next} onToggle={() => setVisible((state) => ({ ...state, next: !state.next }))} autoComplete="new-password" /><div className="sm:col-span-2"><PasswordInput id="admin-confirm-password" label="Confirm new password" value={confirmPassword} onChange={setConfirmPassword} visible={visible.confirm} onToggle={() => setVisible((state) => ({ ...state, confirm: !state.confirm }))} autoComplete="new-password" /></div>{passwordError && <Alert variant="danger" className="sm:col-span-2"><AlertTitle>Password was not changed</AlertTitle><p>{passwordError}</p></Alert>}{passwordMessage && <p role="status" className="flex items-center gap-2 text-sm font-semibold text-primary sm:col-span-2"><CheckCircle2 aria-hidden="true" className="size-4" />{passwordMessage}</p>}<div className="sm:col-span-2"><Button type="submit" disabled={passwordPending}>{passwordPending ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <KeyRound aria-hidden="true" />}{passwordPending ? "Changing…" : "Change password"}</Button></div></form><div className="mt-6 border-t pt-5"><h3 className="font-bold">Sessions</h3><p className="mt-1 text-sm text-muted-foreground">Active sessions managed by Better Auth. Session tokens are never displayed.</p>{sessionsAvailable && sessions.length ? <ul className="mt-3 divide-y rounded-lg border">{sessions.map((session) => <li className="flex flex-wrap items-start justify-between gap-3 p-3" key={session.id}><div className="min-w-0"><p className="text-sm font-semibold">{session.current ? "Current session" : "Other session"}{session.current && <span className="ml-2 text-xs text-primary">This device</span>}</p><p className="mt-1 break-words text-xs text-muted-foreground">{session.userAgent}</p><p className="mt-1 text-xs text-muted-foreground">Started {dateText(session.createdAt)} · Expires {dateText(session.expiresAt)}</p></div></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">{sessionsAvailable ? "No active sessions were returned." : sessionsIssue}</p>}{sessionError && <p role="alert" className="mt-3 text-sm text-destructive">{sessionError}</p>}{sessionMessage && <p role="status" className="mt-3 text-sm font-semibold text-primary">{sessionMessage}</p>}<Button type="button" variant="outline" className="mt-3" onClick={revokeOtherSessions} disabled={!sessionsAvailable || sessionsPending || sessions.length < 2}>{sessionsPending ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <LockKeyhole aria-hidden="true" />}{sessionsPending ? "Signing out…" : "Sign out other sessions"}</Button></div></Card>
        <Card id="platform" className="scroll-mt-24 p-5 sm:p-6"><h2 className="text-lg font-extrabold">Platform information</h2><p className="mt-1 text-sm text-muted-foreground">The application does not have an Admin-editable platform settings store.</p><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/50 p-3"><dt className="text-xs font-semibold text-muted-foreground">Platform name</dt><dd className="mt-1 font-bold">EcoCycle</dd></div><div className="rounded-lg bg-muted/50 p-3"><dt className="text-xs font-semibold text-muted-foreground">Website URL</dt><dd className="mt-1 text-sm">Current application origin</dd></div></dl><p className="mt-3 text-xs text-muted-foreground">Support contacts, organization details and protected service defaults are not stored in an editable platform configuration.</p></Card>
        <Card id="notifications" className="scroll-mt-24 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Bell aria-hidden="true" className="size-5 text-primary" />Notification preferences</h2><p className="mt-2 text-sm text-muted-foreground">Notification preferences are not implemented in the current user model or API. No controls are available here.</p></Card>
        <Card id="services" className="scroll-mt-24 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Workflow aria-hidden="true" className="size-5 text-primary" />Service configuration</h2><p className="mt-1 text-sm text-muted-foreground">Manage existing platform resources in their current Admin sections.</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{[["Pickup requests", "/admin/requests"], ["Waste categories & pricing", "/admin/categories"], ["Service areas", "/admin/service-areas"], ["Operators", "/admin/operators"], ["Payments", "/admin/payments"], ["Analytics & reports", "/admin/analytics"], ["Recycling records", "/admin/recycling"]].map(([label, href]) => <Link className={buttonVariants({ variant: "outline", className: "justify-start" })} href={href} key={href}>{label}</Link>)}</div><p className="mt-3 text-xs text-muted-foreground">Default pickup rules are part of the current application flow and have no separate settings store.</p></Card>
        <Card id="appearance" className="scroll-mt-24 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Sun aria-hidden="true" className="size-5 text-primary" />Appearance</h2><p className="mt-1 text-sm text-muted-foreground">Choose the theme saved by this browser.</p><AppearanceSettings /></Card>
      </div>
    </div>
  </div>
}
