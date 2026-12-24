"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { manageCollectionFee } from "@/app/admin/categories/actions"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import type { AdminCategoryList } from "@/lib/admin-categories"

export function CollectionFees({ feeCatalog, feeAreas }: Pick<AdminCategoryList, "feeCatalog" | "feeAreas">) {
  const router = useRouter()
  const [categoryId, setCategoryId] = useState("")
  const [serviceAreaId, setServiceAreaId] = useState("")
  const [message, setMessage] = useState("")
  const [pending, startTransition] = useTransition()
  const category = feeCatalog.find(item => item.id === categoryId)
  const area = feeAreas.find(item => item.id === serviceAreaId)
  const fee = category?.fees.find(item => item.serviceAreaId === serviceAreaId)

  function change(action: "save" | "approve" | "deactivate", pricePerKg: number) {
    setMessage("")
    startTransition(async () => {
      const result = await manageCollectionFee({ categoryId, serviceAreaId, action, pricePerKg })
      if (!result.success) {
        setMessage(result.message)
        return
      }
      setMessage(action === "save" ? "Fee saved for approval." : action === "approve" ? "Fee published." : "Fee deactivated.")
      router.refresh()
    })
  }

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <h2 className="text-lg font-bold">Collection fees by service area</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold">Waste category
          <Select name="feeCategory" value={categoryId} disabled={pending} onChange={event => { setCategoryId(event.target.value); setMessage("") }}>
            <option value="">Choose a category</option>
            {feeCatalog.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">Service area
          <Select name="feeArea" value={serviceAreaId} disabled={pending} onChange={event => { setServiceAreaId(event.target.value); setMessage("") }}>
            <option value="">Choose an active area</option>
            {feeAreas.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </label>
      </div>
      {category && area && (
        <form key={categoryId + serviceAreaId + fee?.pricePerKg} className="grid gap-3" onSubmit={event => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          change("save", Number(form.get("fee")))
        }}>
          <label className="grid gap-1.5 text-sm font-semibold">Collection fee (BDT/kg)
            <Input name="fee" type="number" required min="0" max="100000" step="0.01" defaultValue={fee?.pricePerKg} disabled={pending} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={pending}>{fee ? "Update fee" : "Save fee"}</Button>
            {fee && (
              <>
                <Badge variant={fee.active ? "success" : "warning"}>{fee.active ? "Published" : "Unpublished"}</Badge>
                <span className="text-sm font-medium">{fee.pricePerKg} BDT/kg</span>
                <Button type="button" variant="outline" disabled={pending} onClick={() => change(fee.active ? "deactivate" : "approve", fee.pricePerKg)}>
                  {fee.active ? "Deactivate fee" : "Approve and publish"}
                </Button>
              </>
            )}
          </div>
          <p className="text-sm text-muted-foreground">Saving a fee pauses bookings for this material in this area until you approve the saved amount.</p>
        </form>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
    </Card>
  )
}
