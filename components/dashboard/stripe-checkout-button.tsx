"use client"

import { useState } from "react"
import { CreditCard } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { startPickupPayment } from "@/app/dashboard/payment-actions"

export function StripeCheckoutButton({ requestNumber, compact = false }: { requestNumber: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function begin() {
    setBusy(true); setError("")
    const result = await startPickupPayment(requestNumber)
    if (result.success) { window.location.assign(result.url); return }
    setError(result.message); setBusy(false)
  }
  return <div className="flex flex-col items-start gap-2">
    <button type="button" disabled={busy} onClick={begin} className={buttonVariants({ size: compact ? "sm" : "default" })}>
      <CreditCard aria-hidden="true" className="size-4" /> {busy ? "Opening secure checkout…" : "Pay securely with Stripe"}
    </button>
    {error && <p role="alert" className="max-w-sm text-sm text-destructive">{error}</p>}
  </div>
}
