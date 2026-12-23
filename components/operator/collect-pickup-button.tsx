"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, PackageCheck } from "lucide-react"
import { markAssignedPickupCollected } from "@/app/operator/requests/actions"
import { RequestStatusBadge } from "@/components/operator/operator-request-status"
import { Alert } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { AdminRequestStatus } from "@/lib/admin-requests"

export function CollectPickupButton({
  requestNumber,
  status,
}: {
  requestNumber: string
  status: AdminRequestStatus
}) {
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const [isPending, startTransition] = useTransition()
  const submitting = useRef(false)
  const router = useRouter()

  function confirmCollection() {
    if (submitting.current || status !== "SCHEDULED") return
    submitting.current = true
    setFeedback(null)
    startTransition(async () => {
      try {
        const result = await markAssignedPickupCollected(requestNumber)
        setFeedback(result)
        if (result.success) {
          setOpen(false)
          router.refresh()
        } else {
          submitting.current = false
        }
      } catch {
        submitting.current = false
        setFeedback({
          success: false,
          message:
            "We couldn’t confirm this collection. Refresh and check the request status.",
        })
      }
    })
  }

  if (status !== "SCHEDULED" || feedback?.success) {
    return feedback ? (
      <Alert variant={feedback.success ? "success" : "danger"}>
        {feedback.message}
      </Alert>
    ) : status === "COLLECTED" ? (
      <Alert variant="success">Pickup marked as collected.</Alert>
    ) : null
  }

  return (
    <div className="min-w-0 space-y-3">
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!submitting.current) {
            setOpen(nextOpen)
            if (nextOpen) setFeedback(null)
          }
        }}
      >
        <DialogTrigger className={buttonVariants({ size: "lg" })}>
          <PackageCheck aria-hidden="true" />
          Mark as collected
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Confirm this pickup was collected?</DialogTitle>
          <DialogDescription>
            Confirm that the pickup for request {requestNumber} has been
            collected. This records the collection time and updates the request
            status.
          </DialogDescription>
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border bg-background p-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Current status
              </p>
              <RequestStatusBadge status={status} />
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                New status
              </p>
              <RequestStatusBadge status="COLLECTED" />
            </div>
          </div>
          {feedback && (
            <Alert variant="danger" className="mt-4">
              {feedback.message}
            </Alert>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <DialogClose
              disabled={isPending}
              className={buttonVariants({ variant: "outline" })}
            >
              Go back
            </DialogClose>
            <button
              type="button"
              onClick={confirmCollection}
              disabled={isPending}
              aria-busy={isPending}
              className={buttonVariants({ size: "lg" })}
            >
              {isPending ? "Updating…" : "Confirm collection"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      {!open && feedback && <Alert variant="danger">{feedback.message}</Alert>}
    </div>
  )
}
