"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, MapPin, Pencil, Plus, Save } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import type { AdminServiceArea } from "@/lib/admin-service-areas"
import { createServiceArea, setServiceAreaActive, updateServiceArea } from "@/app/admin/service-areas/actions"

type AreaKind = AdminServiceArea["kind"]

export function CreateServiceAreaForm({ parents }: { parents: AdminServiceArea[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const [success, setSuccess] = useState(false)
  const [kind, setKind] = useState<AreaKind>("city")
  const [parentId, setParentId] = useState("")
  const allowedParentKind = kind === "zone" ? "city" : kind === "area" ? "zone" : null
  const availableParents = useMemo(
    () => allowedParentKind ? parents.filter((parent) => parent.kind === allowedParentKind) : [],
    [allowedParentKind, parents]
  )
  const selectedParent = availableParents.find((parent) => parent.id === parentId)

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    startTransition(async () => {
      const result = await createServiceArea({
        name: String(form.get("name") || ""),
        kind,
        ...(kind !== "city" && parentId ? { parentId } : {}),
        active: false,
      })
      setMessage(result.message)
      setSuccess(result.success)
      if (result.success) {
        formElement.reset()
        setParentId("")
        setKind("city")
        router.refresh()
      }
    })
  }

  return <Card className="p-4 sm:p-5"><h2 className="text-lg font-bold">Add a city, zone, or service area</h2><p className="mt-1 text-sm text-muted-foreground">New locations start inactive. Activate each level only after confirming collection service is available there.</p><form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(11rem,.8fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_auto]"><label className="grid gap-1.5 text-sm font-semibold">Location type<Select value={kind} onChange={(event) => { setKind(event.target.value as AreaKind); setParentId("") }}><option value="city">City</option><option value="zone">Zone</option><option value="area">Service area</option></Select></label>{kind !== "city" && <label className="grid gap-1.5 text-sm font-semibold">Parent {kind === "zone" ? "city" : "zone"}<Select required value={parentId} onChange={(event) => setParentId(event.target.value)}><option value="">Choose a {kind === "zone" ? "city" : "zone"}</option>{availableParents.map((parent) => <option key={parent.id} value={parent.id}>{parent.pathName}{parent.operational ? " (active)" : " (inactive)"}</option>)}</Select></label>}<label className="grid gap-1.5 text-sm font-semibold">Name<Input name="name" required minLength={2} maxLength={100} placeholder={kind === "city" ? "e.g. Chattogram" : kind === "zone" ? "e.g. Mirpur" : "e.g. Pallabi"} /></label><Button type="submit" disabled={pending || (kind !== "city" && !parentId)}>{pending ? "Creating..." : <><Plus aria-hidden="true" /> Add location</>}</Button>{kind !== "city" && selectedParent && !selectedParent.operational && <p className="text-xs text-muted-foreground sm:col-span-2 xl:col-span-4">Activate the parent {kind === "zone" ? "city" : "zone"} before this location can be activated for bookings.</p>}{message && <p role="status" className={`text-sm ${success ? "text-primary" : "text-destructive"} sm:col-span-2 xl:col-span-4`}>{message}</p>}</form></Card>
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
  return <Dialog><DialogTrigger className={buttonVariants({ variant: "outline", size: "sm" })}><Pencil aria-hidden="true" /> Edit</DialogTrigger><DialogContent><DialogTitle>Edit {area.kind}</DialogTitle><DialogDescription>Existing pickup requests keep their saved location snapshot. Renaming this record updates the label shown for its child locations.</DialogDescription><form onSubmit={submit} className="mt-4 grid gap-3"><label className="grid gap-1.5 text-sm font-semibold">Name<Input name="name" required minLength={2} maxLength={100} defaultValue={area.name} /></label>{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button type="submit" disabled={pending}>{pending ? "Saving..." : <><Save aria-hidden="true" /> Save name</>}</Button></form></DialogContent></Dialog>
}

export function ServiceAreaStatusAction({ area }: { area: AdminServiceArea }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const nextActive = !area.active
  const [verified, setVerified] = useState(false)
  const needsVerification = nextActive && area.kind === "area"
  return <Dialog onOpenChange={() => { setVerified(false); setMessage("") }}><DialogTrigger className={buttonVariants({ variant: area.active ? "outline" : "secondary", size: "sm" })}>{area.active ? "Deactivate" : "Activate"}</DialogTrigger><DialogContent><DialogTitle>{nextActive ? `Activate ${area.kind}?` : `Deactivate ${area.kind}?`}</DialogTitle><DialogDescription>{nextActive ? !area.parentsOperational ? "The parent city or zone must be active before this location can accept bookings." : "Confirm collection coverage for this location. Bookings require an active city, zone and verified service area." : `${area.totalPickupRequests} existing pickup request(s) reference this location. Deactivation preserves those records and prevents new bookings through this location or its descendants.`}</DialogDescription><div className="mt-5 grid gap-3">{needsVerification && area.parentsOperational && <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} className="size-4 accent-primary" />I verified that collection is available in {area.pathName}.</label>}{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button disabled={pending || (nextActive && !area.parentsOperational) || (needsVerification && !verified)} onClick={() => startTransition(async () => { const result = await setServiceAreaActive(area.id, nextActive, verified); setMessage(result.message); if (result.success) router.refresh() })}>{pending ? "Updating..." : <><Check aria-hidden="true" /> Confirm {nextActive ? "activation" : "deactivation"}</>}</Button></div></DialogContent></Dialog>
}

export function AreaIcon() { return <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><MapPin aria-hidden="true" className="size-5" /></span> }
