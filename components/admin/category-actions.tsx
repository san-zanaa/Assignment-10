"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, Pencil, Plus, Save } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Select } from "@/components/ui/select"
import { createWasteCategory, setWasteCategoryActive, updateWasteCategory } from "@/app/admin/categories/actions"
import type { AdminWasteCategory } from "@/lib/admin-categories"

function CategoryFields({ category }: { category?: AdminWasteCategory }) {
  return <>
    <label className="grid gap-1.5 text-sm font-semibold">Category name<Input name="name" required minLength={2} maxLength={100} defaultValue={category?.name} placeholder="e.g. Glass" /></label>
    <label className="grid gap-1.5 text-sm font-semibold">Description<textarea name="description" required minLength={10} maxLength={1000} defaultValue={category?.description} rows={3} placeholder="Describe accepted material and preparation." className="min-h-24 rounded-lg border bg-background px-3 py-2 text-sm font-normal" /></label>
    <label className="grid gap-1.5 text-sm font-semibold">Collection fee (BDT/kg)<Input name="pricePerKg" type="number" min="0" max="100000" step="0.01" required defaultValue={category?.pricePerKg ?? ""} placeholder="0.00" /></label>
  </>
}

export function CreateCategoryForm({ needsSetup, templates }: {
  needsSetup: boolean
  templates: string[]
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const [success, setSuccess] = useState(false)
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const pricePerKg = Number(form.get("pricePerKg"))
    startTransition(async () => {
      const result = await createWasteCategory({ name: String(form.get("name") || ""), description: String(form.get("description") || ""), pricePerKg, active: false })
      setMessage(result.success ? "Category saved. Under Collection pricing coverage, choose an active area, save a draft fee, then approve and publish it." : result.message)
      setSuccess(result.success)
      if (result.success) { formElement.reset(); router.refresh() }
    })
  }
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="text-lg font-bold">Create a waste category</h2>
      {needsSetup && (
        <Alert variant="warning" className="mt-3">
          <AlertTitle>Live pickups need an active waste category</AlertTitle>
          <p>Choose a material and an active area under Collection pricing coverage. Save the fee, then approve and publish it to activate the category.</p>
        </Alert>
      )}
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:items-end">
        {templates.length > 0 && (
          <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2 xl:col-span-4">
            Material template
            <Select onChange={(event) => {
              const form = event.currentTarget.form
              if (!form) return
              const name = form.elements.namedItem("name") as HTMLInputElement
              const price = form.elements.namedItem("pricePerKg") as HTMLInputElement
              name.value = event.currentTarget.value
              price.value = ""
            }}>
              <option value="">Enter a custom category</option>
              {templates.map((name) => <option key={name} value={name}>{name}</option>)}
            </Select>
          </label>
        )}
        <CategoryFields />
        <Button type="submit" disabled={pending}>{pending ? "Creating…" : <><Plus aria-hidden="true" /> Add category</>}</Button>
        {message && <p role="status" className={`text-sm ${success ? "text-primary" : "text-destructive"} sm:col-span-2 xl:col-span-4`}>{message}</p>}
      </form>
    </Card>
  )
}

export function EditCategoryDialog({ category }: { category: AdminWasteCategory }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const pricePerKg = Number(form.get("pricePerKg"))
    startTransition(async () => {
      const result = await updateWasteCategory(category.id, { name: String(form.get("name") || ""), description: String(form.get("description") || ""), pricePerKg })
      setMessage(result.message)
      if (result.success) router.refresh()
    })
  }
  return <Dialog><DialogTrigger className={buttonVariants({ variant: "outline", size: "sm" })}><Pencil aria-hidden="true" /> Edit</DialogTrigger><DialogContent><DialogTitle>Edit category & pricing</DialogTitle><DialogDescription>{category.serviceAreaId ? "Changing the name or fee pauses new bookings until an Admin approves the revised fee. Existing pickups keep their original fee." : "Changes apply to new pickup requests. Existing request price snapshots are preserved."}</DialogDescription><form onSubmit={submit} className="mt-4 grid gap-3"><CategoryFields category={category} />{message && <p role="status" className="text-sm text-destructive">{message}</p>}<Button type="submit" disabled={pending}>{pending ? "Saving…" : <><Save aria-hidden="true" /> Save changes</>}</Button></form></DialogContent></Dialog>
}

export function CategoryStatusAction({ category }: { category: AdminWasteCategory }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const nextActive = !category.active
  // Live categories without a dedicated area are published through their reviewed area fee.
  if (!category.isDemo && !category.serviceAreaId && nextActive) {
    return <a className={buttonVariants({ variant: "outline", size: "sm" })} href="#collection-pricing">Set fee & publish</a>
  }
  const approve = nextActive && category.pricePerKg !== null && !category.isDemo
  const approvedPrice = approve ? category.pricePerKg ?? undefined : undefined
  return (
    <Dialog onOpenChange={() => setMessage("")}>
      <DialogTrigger className={buttonVariants({ variant: category.active ? "outline" : "secondary", size: "sm" })}>
        {approve ? "Approve fee" : nextActive ? "Activate" : "Deactivate"}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{approve ? "Approve collection fee?" : nextActive ? "Activate category?" : "Deactivate category?"}</DialogTitle>
        <DialogDescription>
          {approve
            ? `Approve ${category.pricePerKg} BDT/kg for ${category.name}${category.areaName ? " in " + category.areaName : ""}. Customers can book this material at that rate.`
            : nextActive
              ? "Customers will be able to select this category for new pickup requests."
              : "New pickups will exclude this category. Existing requests keep their saved prices."}
        </DialogDescription>
        <div className="mt-5 grid gap-3">
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button disabled={pending} onClick={() => startTransition(async () => {
            const result = await setWasteCategoryActive(category.id, nextActive, approvedPrice)
            setMessage(result.message)
            if (result.success) router.refresh()
          })}>
            <Check aria-hidden="true" />
            {pending ? "Updating…" : approve ? "Approve and activate" : nextActive ? "Confirm activation" : "Confirm deactivation"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
