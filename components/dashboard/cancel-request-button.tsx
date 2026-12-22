"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, XCircle } from "lucide-react"
import { cancelMyRequest } from "@/app/dashboard/my-requests/actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Alert, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function CancelRequestButton({
  requestNumber,
  canCancel,
}: {
  requestNumber: string
  canCancel: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const inFlight = useRef(false)

  async function confirmCancellation() {
    if (inFlight.current || !canCancel || result?.success) return
    inFlight.current = true
    setPending(true)
    setResult(null)
    try {
      const response = await cancelMyRequest(requestNumber)
      setResult(response)
      if (response.success) router.refresh()
    } catch {
      setResult({
        success: false,
        message: "We couldn't confirm the cancellation. Please try again.",
      })
    } finally {
      setPending(false)
      inFlight.current = false
    }
  }

  if (!canCancel && !result?.success) return null
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next)
      }}
    >
      {canCancel && !result?.success && (
        <DialogTrigger
          className={buttonVariants({ variant: "destructive", size: "sm" })}
          aria-label={`Cancel request ${requestNumber}`}
        >
          <XCircle aria-hidden="true" /> Cancel request
        </DialogTrigger>
      )}
      {result?.success && (
        <p role="status" className="text-sm font-semibold text-success">
          Request cancelled
        </p>
      )}
      <DialogContent>
        <DialogTitle>
          {result?.success
            ? "Request cancelled"
            : "Cancel this pickup request?"}
        </DialogTitle>
        <DialogDescription className="break-words">
          {result?.success
            ? `Request ${requestNumber} has been cancelled.`
            : `Request ${requestNumber} will be cancelled. This action cannot be undone.`}
        </DialogDescription>
        {result && (
          <Alert
            variant={result.success ? "success" : "danger"}
            className="mt-4"
          >
            <AlertTitle>
              {result.success
                ? "Cancellation confirmed"
                : "Cancellation unavailable"}
            </AlertTitle>
            {result.message}
          </Alert>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            {result?.success ? "Done" : "Keep request"}
          </Button>
          {!result?.success && (
            <Button
              type="button"
              variant="destructive"
              disabled={pending || !canCancel}
              onClick={confirmCancellation}
            >
              {pending && (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              )}
              {pending ? "Cancelling…" : "Confirm cancellation"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
