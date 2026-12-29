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
import { Alert } from "@/components/ui/alert"

const statusLabel = { DRAFT: "Draft", PENDING: "Pending review", APPROVED: "Approved", DEACTIVATED: "Deactivated" } as const

export function CollectionFees({ feeCatalog, feeAreas }: Pick<AdminCategoryList, "feeCatalog" | "feeAreas">) {
  const router = useRouter()
  const [serviceAreaId, setServiceAreaId] = useState(feeAreas[0]?.id ?? "")
  const [message, setMessage] = useState("")
  const [pending, startTransition] = useTransition()
  const area = feeAreas.find(item => item.id === serviceAreaId)
  const categories = feeCatalog
    .filter(category => !area || !category.serviceAreaId || category.serviceAreaId === serviceAreaId)
    .sort((a, b) => a.name.localeCompare(b.name))

  function change(categoryId: string, action: "save" | "approve" | "deactivate", pricePerKg: number) {
    setMessage("")
    startTransition(async () => {
      const result = await manageCollectionFee({ categoryId, serviceAreaId, action, pricePerKg })
      if (!result.success) {
        setMessage(result.message)
        return
      }
      setMessage(`${action === "save" ? "Draft saved" : action === "approve" ? "Fee approved and published" : "Fee deactivated"}.`)
      router.refresh()
    })
  }

  function FeeRow({ category }: { category: (typeof categories)[number] }) {
    const fee = area && category.fees.find(item => item.serviceAreaId === serviceAreaId)
    const label = fee ? statusLabel[fee.status] : "Missing"
    const variant = fee?.status === "APPROVED" ? "success" : fee?.status === "DEACTIVATED" ? "neutral" : "warning"
    return <tr className="border-t align-top">
      <td className="px-3 py-3 font-semibold">{area?.name ?? "Choose an active area"}</td>
      <td className="px-3 py-3"><div className="font-semibold">{category.name}</div>{!category.active && <Badge variant="neutral">Inactive</Badge>}<div className="mt-1 text-xs text-muted-foreground">{category.description}</div></td>
      <td className="px-3 py-3">
        <Input aria-label={`${category.name} price per kilogram`} key={`${category.id}-${serviceAreaId}-${fee?.pricePerKg ?? "missing"}-${fee?.status ?? "missing"}`} form={`fee-${category.id}`} name="fee" type="number" required min="0" max="100000" step="0.01" defaultValue={fee?.pricePerKg ?? ""} disabled={pending || !area} className="w-32" />
      </td>
      <td className="px-3 py-3"><Badge variant={variant}>{label}</Badge>{fee && <p className="mt-1 text-xs text-muted-foreground">{fee.pricePerKg.toLocaleString("en-BD")} BDT/kg</p>}</td>
      <td className="px-3 py-3"><div className="flex min-w-40 flex-wrap gap-2">
        <form id={`fee-${category.id}`} onSubmit={event => { event.preventDefault(); if (area) change(category.id, "save", Number(new FormData(event.currentTarget).get("fee"))) }}><Button type="submit" size="sm" variant="outline" disabled={pending || !area}>Save draft</Button></form>
        {fee && (!category.active || fee.status !== "APPROVED") && <Button type="button" size="sm" disabled={pending} aria-label={`Approve & publish ${category.name} at ${fee.pricePerKg} BDT/kg for ${area?.name}`} onClick={() => change(category.id, "approve", fee.pricePerKg)}>Approve & publish</Button>}
        {fee?.status === "APPROVED" && category.active && <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => change(category.id, "deactivate", fee.pricePerKg)}>Deactivate</Button>}
      </div></td>
    </tr>
  }

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div id="collection-pricing" tabIndex={-1} className="scroll-mt-24"><h2 className="text-lg font-bold">Collection pricing coverage</h2><p className="mt-1 text-sm text-muted-foreground">Save a fee for the selected area, then approve and publish it to activate the material.</p></div>
      <label className="grid max-w-xl gap-1.5 text-sm font-semibold">Service area
          <Select name="feeArea" value={serviceAreaId} disabled={pending} onChange={event => { setServiceAreaId(event.target.value); setMessage("") }}>
            <option value="">Choose an active area</option>
            {feeAreas.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
      </label>
      {!feeAreas.length && <Alert variant="warning">There are no active service areas available to configure.</Alert>}
      {area && !categories.length && <Alert variant="warning">There are no waste categories to price for this area.</Alert>}
      {categories.length > 0 && <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-muted"><tr>{["Service area", "Category", "Price/kg (BDT)", "Status", "Actions"].map(label => <th key={label} scope="col" className="px-3 py-3 font-bold">{label}</th>)}</tr></thead><tbody>{categories.map(category => <FeeRow key={`${category.id}-${serviceAreaId}`} category={category} />)}</tbody></table></div>}
      <p className="text-xs text-muted-foreground">Drafts are private. Only an explicitly approved rate is available to customers. No price is copied between areas.</p>
      {message && <p role="status" className="text-sm">{message}</p>}
    </Card>
  )
}
