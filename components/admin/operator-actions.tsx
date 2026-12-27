"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Pencil, Power, UserPlus } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { AdminOperator } from "@/lib/admin-operators"
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy"
import { createOperatorAccount, setOperatorActive, updateOperatorName } from "@/app/admin/operators/actions"

export function CreateOperatorForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const [success, setSuccess] = useState(false)
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const name = String(form.get("name") || "")
    const email = String(form.get("email") || "")
    const password = String(form.get("password") || "")
    startTransition(async () => {
      const result = await createOperatorAccount({ name, email, password })
      setMessage(result.message)
      setSuccess(result.success)
      if (result.success) {
        formElement.reset()
        router.refresh()
      }
    })
  }
  return <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1.2fr_1fr_auto] xl:items-end">
    <label className="grid gap-1.5 text-sm font-semibold">Full name<Input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
    <label className="grid gap-1.5 text-sm font-semibold">Email address<Input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
    <label className="grid gap-1.5 text-sm font-semibold">Initial password<Input name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} maxLength={MAX_PASSWORD_LENGTH} autoComplete="new-password" /><span className="text-xs font-normal text-muted-foreground">Password is hashed by Better Auth and never returned. No invitation email is configured.</span></label>
    <Button type="submit" disabled={pending}>{pending ? "Creating…" : <><UserPlus aria-hidden="true" /> Create operator</>}</Button>
    {message && <p role="status" className={`text-sm ${success ? "text-primary" : "text-destructive"} sm:col-span-2 xl:col-span-4`}>{message}</p>}
  </form>
}

export function OperatorNameEditor({ operator }: { operator: AdminOperator }) {
  const router = useRouter()
  const [name, setName] = useState(operator.name)
  const [message, setMessage] = useState("")
  const [pending, startTransition] = useTransition()
  return <form onSubmit={(event) => {
    event.preventDefault()
    startTransition(async () => {
      const result = await updateOperatorName(operator.id, name)
      setMessage(result.message)
      if (result.success) router.refresh()
    })
  }} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
    <label className="grid gap-1.5 text-sm font-semibold">Full name<Input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required /></label>
    <Button type="submit" disabled={pending || name.trim() === operator.name}>{pending ? "Saving…" : "Save name"}</Button>
    {message && <p role="status" className="text-sm text-primary sm:col-span-2">{message}</p>}
  </form>
}

export function OperatorStatusAction({ operator }: { operator: AdminOperator }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const active = operator.status === "ACTIVE"
  if (operator.status === "BANNED") return <p className="text-sm text-muted-foreground">This account is restricted by authentication settings and cannot be changed here.</p>
  return <Dialog><DialogTrigger className={buttonVariants({ variant: active ? "outline" : "default", size: "sm" })}><Power aria-hidden="true" />{active ? "Deactivate" : "Activate"}</DialogTrigger><DialogContent><DialogTitle>{active ? "Deactivate operator?" : "Activate operator?"}</DialogTitle><DialogDescription>{active ? operator.currentAssignedRequests > 0 ? `This operator has ${operator.currentAssignedRequests} active assigned request(s). Reassign or complete those requests before deactivation.` : "The operator will not be able to access protected operator APIs or receive new assignments." : "The operator can sign in and become eligible for new assignments again."}</DialogDescription><div className="mt-5 grid gap-3">{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button disabled={pending || (active && operator.currentAssignedRequests > 0)} onClick={() => startTransition(async () => { const result = await setOperatorActive(operator.id, !active); setMessage(result.message); if (result.success) router.refresh() })}>{pending ? "Updating…" : <><Check aria-hidden="true" /> Confirm {active ? "deactivation" : "activation"}</>}</Button></div></DialogContent></Dialog>
}

export function OperatorQuickEdit({ operator }: { operator: AdminOperator }) {
  return <details className="rounded-xl border bg-card p-4"><summary className="flex cursor-pointer list-none items-center gap-2 font-bold"><Pencil aria-hidden="true" className="size-4 text-primary" /> Edit operator name</summary><div className="mt-4"><OperatorNameEditor operator={operator} /></div></details>
}
