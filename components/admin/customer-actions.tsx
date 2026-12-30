"use client"

import { actionFailure, toast } from "@/components/ui/toast"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Pencil, Power, Save } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AdminCustomer } from "@/lib/admin-customers"
import { setCustomerActive, updateCustomerName } from "@/app/admin/customers/actions"

export function CustomerNameEditor({ customer }: { customer: AdminCustomer }) {
  const router = useRouter()
  const [name, setName] = useState(customer.name)
  const [pending, startTransition] = useTransition()
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      const result = await updateCustomerName(customer.id, name).catch(actionFailure)
      toast(result.message, result.success ? "success" : "error")
      if (result.success) router.refresh()
    })
  }
  return <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
    <label className="grid gap-1.5 text-sm font-semibold" htmlFor="customer-name">Full name<Input id="customer-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required /></label>
    <Button type="submit" disabled={pending || name.trim() === customer.name}>{pending ? "Saving…" : <><Save aria-hidden="true" /> Save name</>}</Button>

  </form>
}

export function CustomerStatusAction({ customer }: { customer: AdminCustomer }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  if (customer.status === "BANNED") return <p className="text-sm text-muted-foreground">This account is restricted by authentication settings and cannot be changed here.</p>
  const active = customer.status === "ACTIVE"
  const nextActive = !active
  return <Dialog>
    <DialogTrigger className={buttonVariants({ variant: active ? "outline" : "default", size: "sm" })}>
      <Power aria-hidden="true" /> {active ? "Deactivate account" : "Activate account"}
    </DialogTrigger>
    <DialogContent>
      <DialogTitle>{nextActive ? "Activate customer account?" : "Deactivate customer account?"}</DialogTitle>
      <DialogDescription>{nextActive ? "The customer will be able to use protected customer APIs again." : "The customer will lose access to protected customer APIs. Their requests and payment records will remain."}</DialogDescription>
      <div className="mt-5 grid gap-3">

        <Button disabled={pending} onClick={() => startTransition(async () => {
          const result = await setCustomerActive(customer.id, nextActive).catch(actionFailure)
          toast(result.message, result.success ? "success" : "error")
          if (result.success) router.refresh()
        })}>{pending ? "Updating…" : <><Check aria-hidden="true" /> Confirm {nextActive ? "activation" : "deactivation"}</>}</Button>
      </div>
    </DialogContent>
  </Dialog>
}

export function CustomerQuickEdit({ customer }: { customer: AdminCustomer }) {
  return <details className="rounded-xl border bg-card p-4">
    <summary className="flex cursor-pointer list-none items-center gap-2 font-bold"><Pencil aria-hidden="true" className="size-4 text-primary" /> Edit customer name</summary>
    <div className="mt-4"><CustomerNameEditor customer={customer} /></div>
  </details>
}
