"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { cancelPickupCheckout, getPickupPaymentStatus, startPickupPayment } from "@/app/dashboard/payment-actions"
import { buttonVariants } from "@/components/ui/button"
import { ActionToast, toast } from "@/components/ui/toast"

type Status = { status?: string; requestNumber?: string; canRetry?: boolean }
export function PaymentReturnStatus({ paymentId, cancelled }: { paymentId: string; cancelled: boolean }) {
  const [payment, setPayment] = useState<Status | null>(null)
  const [message, setMessage] = useState("Checking payment with the server…")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    let polls = 0
    let cancellationSent = false
    let timer: ReturnType<typeof setTimeout> | undefined
    async function poll() {
      polls += 1
      if (cancelled && !cancellationSent) { cancellationSent = true; await cancelPickupCheckout(paymentId) }
      const result = await getPickupPaymentStatus(paymentId)
      if (!alive) return
      if (!result.success) {
        setMessage(polls < 24 ? result.message : `${result.message} Refresh this page to try again.`)
        if (polls < 24) timer = setTimeout(poll, 5000)
        return
      }
      setPayment(result.data)
      if (result.data.status === "PAID") setMessage("Payment confirmed by Stripe. Your pickup request is now paid.")
      else if (result.data.status === "FAILED") setMessage("This payment attempt failed or expired. You can retry from your request.")
      else {
        setMessage(polls < 24 ? "Payment is still being verified. This page will update automatically." : "Payment is still pending verification. Refresh this page to check again.")
        if (polls < 24) timer = setTimeout(poll, 2500)
      }
    }
    void poll()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [cancelled, paymentId])
  async function retry() {
    if (!payment?.requestNumber) return
    setBusy(true)
    const result = await startPickupPayment(payment.requestNumber)
    if (result.success) window.location.assign(result.url)
    else { toast(result.message, "error"); setBusy(false) }
  }
  return <div className="mt-6 rounded-xl border bg-card p-5" aria-live="polite">
    <ActionToast message={payment?.status === "PAID" || payment?.status === "FAILED" ? message : null} kind={payment?.status === "PAID" ? "success" : "error"} />
    <p className="font-semibold">{message}</p>
    {payment?.status && <p className="mt-2 text-sm text-muted-foreground">Status: {payment.status}</p>}
    <div className="mt-4 flex flex-wrap gap-3">
      {payment?.requestNumber && <Link className={buttonVariants({ variant: "outline" })} href={`/dashboard/my-requests/${encodeURIComponent(payment.requestNumber)}`}>View pickup request</Link>}
      {payment?.canRetry && <button className={buttonVariants()} disabled={busy} onClick={retry}>{busy ? "Opening checkout…" : "Retry payment"}</button>}
      <Link className={buttonVariants({ variant: "ghost" })} href="/dashboard/payment-history">Payment history</Link>
    </div>
  </div>
}
