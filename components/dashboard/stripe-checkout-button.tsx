"use client"

import { useState } from "react"
import { CreditCard } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { startPickupPayment } from "@/app/dashboard/payment-actions"
import { toast } from "@/components/ui/toast"

export function StripeCheckoutButton({ requestNumber, compact = false }: { requestNumber: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  async function begin() {
    setBusy(true)
    try {
      const result = await startPickupPayment(requestNumber)
      if (result.success) { window.location.assign(result.url); return }
      toast(result.message, "error")
    } catch {
      toast("The payment service could not be reached. Please try again.", "error")
    } finally {
      setBusy(false)
    }
  }
  return <div className="flex flex-col items-start gap-2">
    <button type="button" disabled={busy} onClick={begin} className={buttonVariants({ size: compact ? "sm" : "default" })}>
      <CreditCard aria-hidden="true" className="size-4" /> {busy ? "Opening secure checkout…" : "Pay securely with Stripe"}
    </button>
  </div>
}
