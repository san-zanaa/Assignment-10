"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { updateBuybackRate } from "@/app/admin/categories/buyback-actions"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

type Revision = {
  revision: number
  status: "PROPOSED" | "CONFIRMED"
  ratePerKg: number
  at: string
}
export type BuybackRate = Omit<Revision, "at"> & {
  id: string
  area: string
  material: string
  history: Revision[]
}

const date = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
})

function RateRow({ rate }: { rate: BuybackRate }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const proposed = rate.status === "PROPOSED"

  function save(form: FormData) {
    startTransition(async () => {
      const error = await updateBuybackRate(rate.id, rate.revision, form)
      setMessage(error)
      router.refresh()
    })
  }

  return (
    <li className="grid gap-2 border-t py-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <h3 className="font-semibold">{rate.material}</h3>
        <p className="mt-1 text-sm">{rate.area} · {rate.ratePerKg} BDT/kg{" "}
          <Badge variant={proposed ? "warning" : "success"}>{proposed ? "Proposed" : "Confirmed"}</Badge>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Dialog>
          <DialogTrigger className="rounded-lg border px-3 py-2 text-sm font-semibold">Edit rate</DialogTrigger>
          <DialogContent>
            <DialogTitle>{rate.material}</DialogTitle>
            <DialogDescription>Saving a new rate creates a proposal that requires confirmation.</DialogDescription>
            <form action={save} className="mt-4 grid gap-3">
              <input type="hidden" name="action" value="propose" />
              <label className="grid gap-1">Buyback rate (BDT/kg)
                <Input required type="number" min="0.01" max="100000" step="0.01" name="ratePerKg" defaultValue={rate.ratePerKg} />
              </label>
              {message && <p role="alert" className="text-destructive">{message}</p>}
              <Button type="submit" disabled={pending}>Save proposal</Button>
            </form>
          </DialogContent>
        </Dialog>
        {proposed && (
          <Dialog>
            <DialogTrigger className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Confirm rate</DialogTrigger>
            <DialogContent>
              <DialogTitle>Approve this buyback rate?</DialogTitle>
              <DialogDescription>{rate.area} · {rate.material} · {rate.ratePerKg} BDT/kg</DialogDescription>
              <form action={save} className="mt-4 grid gap-3">
                <input type="hidden" name="action" value="confirm" />
                {message && <p role="alert" className="text-destructive">{message}</p>}
                <Button type="submit" disabled={pending}>Confirm buyback rate</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>
      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer">Rate history</summary>
        {rate.history.map((entry) => (
          <p key={entry.revision} className="mt-2">
            {date.format(new Date(entry.at))} · {entry.ratePerKg} BDT/kg · {entry.status === "PROPOSED" ? "Proposed" : "Confirmed"}
          </p>
        ))}
      </details>
    </li>
  )
}

export function BuybackRates({ rates }: { rates: BuybackRate[] }) {
  return (
    <Card className="p-4 sm:p-5">
      <details id="buyback-rates">
        <summary className="cursor-pointer text-lg font-bold">Buyback market references</summary>
        <p className="my-3 text-sm text-muted-foreground">
          These are separate resale/buyback references, never customer collection fees. Admin must verify local buyer offers before confirming a buyback rate; this data never fills or changes collection pricing.
        </p>
        <div className="mb-3 rounded-lg border bg-muted/40 p-3 text-sm">
          <h3 className="font-bold">Dhaka market research reference</h3>
          <p className="mt-1 text-muted-foreground">A 2026 study of 15 DNCC secondary transfer stations reports mixed wastepaper and low-grade contaminated fractions around BDT 2–6/kg, transparent PET around USD 0.25/kg (about BDT 31/kg at the study’s stated exchange rate), and ferrous scrap near BDT 84/kg. These are observed market values, vary by grade and condition, and are not recommended service fees.</p>
          <a className="mt-2 inline-block font-semibold text-primary underline underline-offset-2" href="https://www.mdpi.com/2813-0391/4/3/28" target="_blank" rel="noreferrer">Read the study (published 5 Aug 2026; field data through Jan 2025)</a>
        </div>
        <ul>{rates.map((rate) => <RateRow key={rate.id + "-" + rate.revision} rate={rate} />)}</ul>
      </details>
    </Card>
  )
}
