"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, PackageCheck } from "lucide-react"
import { markAssignedPickupCollected } from "@/app/operator/requests/actions"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function CollectPickupButton({
  requestNumber,
}: {
  requestNumber: string
}) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function confirmCollection() {
    setMessage("")
    startTransition(async () => {
      const result = await markAssignedPickupCollected(requestNumber)
      setMessage(result.message)
      if (result.success) {
        setOpen(false)
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={buttonVariants({ size: "lg" })}>
          <PackageCheck aria-hidden="true" />
          Mark as collected
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Confirm this pickup was collected?</DialogTitle>
          <DialogDescription>
            This records the collection time for request {requestNumber}. Actual
            weights are not recorded in this workflow.
          </DialogDescription>
          {message && <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger-surface p-3 text-sm font-semibold text-destructive">{message}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <DialogClose className={buttonVariants({ variant: "outline" })}>
              Go back
            </DialogClose>
            <button
              type="button"
              onClick={confirmCollection}
              disabled={isPending}
              className={buttonVariants({ size: "lg" })}
            >
              {isPending ? "Updating…" : "Confirm collection"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      {message && (
        <p
          role="status"
          className="text-sm font-semibold text-muted-foreground"
        >
          {message}
        </p>
      )}
      {message.startsWith("Pickup marked") && (
        <CheckCircle2 aria-label="Collection confirmed" className="sr-only" />
      )}
    </div>
  )
}
