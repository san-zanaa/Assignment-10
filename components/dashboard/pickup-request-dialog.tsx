"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2 } from "lucide-react"
import {
  loadPickupOptionsForDialog,
} from "@/app/dashboard/request-pickup/actions"
import { PickupForm } from "@/components/dashboard/pickup-form"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { PickupOptions } from "@/lib/pickup-types"

export function PickupRequestDialog({ customerName }: { customerName: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<PickupOptions | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [discardPrompt, setDiscardPrompt] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  async function loadOptions() {
    setLoading(true)
    setLoadError("")
    const result = await loadPickupOptionsForDialog()
    if (result.success) setOptions(result.data)
    else setLoadError(result.message)
    setLoading(false)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setOpen(true)
      setDiscardPrompt(false)
      if (!options && !loading && !loadError) void loadOptions()
      return
    }
    if (pending) return
    if (dirty && !submitted) {
      setDiscardPrompt(true)
      return
    }
    setOpen(false)
    setDiscardPrompt(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        className={buttonVariants({ size: "lg" }) + " mt-4 h-auto min-h-12 whitespace-normal"}
      >
        New Pickup Request <ArrowRight aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] max-w-5xl overflow-y-auto p-4 pr-12 sm:p-6">
        <DialogTitle className="text-2xl">New pickup request</DialogTitle>
        <DialogDescription>
          Enter your pickup details, review the server-calculated estimate, then submit your request.
        </DialogDescription>
        {discardPrompt && (
          <Alert variant="warning" className="mt-4">
            <AlertTitle>Discard this pickup request?</AlertTitle>
            <p className="mt-1 text-sm">Your entered details will be cleared if you close this dialog.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setDiscardPrompt(false)}>
                Keep editing
              </Button>
              <Button type="button" size="sm" variant="destructive" onClick={() => { setDirty(false); setOpen(false); setDiscardPrompt(false) }}>
                Discard and close
              </Button>
            </div>
          </Alert>
        )}
        <div className="mt-5 min-w-0">
          {loading && (
            <div role="status" className="flex min-h-36 items-center justify-center gap-3 text-sm text-muted-foreground">
              <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
              Loading active waste categories and service areas…
            </div>
          )}
          {!loading && loadError && (
            <Alert variant="danger">
              <AlertTitle>Pickup options unavailable</AlertTitle>
              <p className="mt-1 text-sm">{loadError}</p>
              <Button type="button" variant="outline" className="mt-3" onClick={() => void loadOptions()}>
                Retry loading options
              </Button>
            </Alert>
          )}
          {!loading && options && (!options.categories.length || !options.serviceAreas.length) && (
            <Alert>
              <AlertTitle>Pickup booking is currently unavailable</AlertTitle>
              <p className="mt-1 text-sm">There are no active priced categories or service areas to select right now.</p>
            </Alert>
          )}
          {!loading && options?.categories.length && options.serviceAreas.length ? (
            <PickupForm
              options={options}
              customerName={customerName}
              showSummary={false}
              onDirtyChange={setDirty}
              onSubmittingChange={setPending}
              onSubmitted={() => { setSubmitted(true); router.refresh() }}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
