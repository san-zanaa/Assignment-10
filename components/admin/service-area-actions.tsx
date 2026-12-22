"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, MapPin, Pencil, Plus, Save } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { AdminServiceArea } from "@/lib/admin-service-areas"
import { createServiceArea, setServiceAreaActive, updateServiceArea } from "@/app/admin/service-areas/actions"

export function CreateServiceAreaForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const [success, setSuccess] = useState(false)
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    startTransition(async () => {
      const result = await createServiceArea({ name: String(form.get("name") || ""), active: form.get("active") === "on" })
      setMessage(result.message)
      setSuccess(result.success)
      if (result.success) { formElement.reset(); router.refresh() }
    })
  }
  return <Card className="p-4 sm:p-5"><h2 className="text-lg font-bold">Create a service area</h2><p className="mt-1 text-sm text-muted-foreground">Only the name and active status are currently supported by the service area model.</p><form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[minmax(12rem,1fr)_minmax(12rem,1fr)_auto] sm:items-end"><label className="grid gap-1.5 text-sm font-semibold">Area name<Input name="name" required minLength={2} maxLength={100} placeholder="e.g. Mirpur" /></label><label className="flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked className="size-4 accent-primary" />Active for new pickup requests</label><Button type="submit" disabled={pending}>{pending ? "Creating…" : <><Plus aria-hidden="true" /> Add service area</>}</Button>{message && <p role="status" className={`text-sm ${success ? "text-primary" : "text-destructive"} sm:col-span-3`}>{message}</p>}</form></Card>
}

export function EditServiceAreaDialog({ area }: { area: AdminServiceArea }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get("name") || "")
    startTransition(async () => {
      const result = await updateServiceArea(area.id, { name })
      setMessage(result.message)
      if (result.success) router.refresh()
    })
  }
  return <Dialog><DialogTrigger className={buttonVariants({ variant: "outline", size: "sm" })}><Pencil aria-hidden="true" /> Edit</DialogTrigger><DialogContent><DialogTitle>Edit service area</DialogTitle><DialogDescription>Existing pickup requests keep their saved area ID and name snapshot.</DialogDescription><form onSubmit={submit} className="mt-4 grid gap-3"><label className="grid gap-1.5 text-sm font-semibold">Area name<Input name="name" required minLength={2} maxLength={100} defaultValue={area.name} /></label>{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button type="submit" disabled={pending}>{pending ? "Saving…" : <><Save aria-hidden="true" /> Save name</>}</Button></form></DialogContent></Dialog>
}

export function ServiceAreaStatusAction({ area }: { area: AdminServiceArea }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const nextActive = !area.active
  return <Dialog><DialogTrigger className={buttonVariants({ variant: area.active ? "outline" : "secondary", size: "sm" })}>{area.active ? "Deactivate" : "Activate"}</DialogTrigger><DialogContent><DialogTitle>{nextActive ? "Activate service area?" : "Deactivate service area?"}</DialogTitle><DialogDescription>{nextActive ? "Customers will be able to choose this area for new pickup requests." : `${area.totalPickupRequests} existing pickup request(s) reference this area. Deactivation keeps those requests intact and blocks this area for new requests.`}</DialogDescription><div className="mt-5 grid gap-3">{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button disabled={pending} onClick={() => startTransition(async () => { const result = await setServiceAreaActive(area.id, nextActive); setMessage(result.message); if (result.success) router.refresh() })}>{pending ? "Updating…" : <><Check aria-hidden="true" /> Confirm {nextActive ? "activation" : "deactivation"}</>}</Button></div></DialogContent></Dialog>
}

export function AreaIcon() { return <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><MapPin aria-hidden="true" className="size-5" /></span> }
