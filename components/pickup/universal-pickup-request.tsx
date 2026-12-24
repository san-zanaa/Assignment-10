"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  getPickupDialogAccess,
  loadPickupOptionsForDialog,
} from "@/app/dashboard/request-pickup/actions"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { PickupForm } from "@/components/dashboard/pickup-form"
import type { PickupOptions } from "@/lib/pickup-types"

type OpenPickupRequest = () => Promise<void>
const PickupRequestContext = createContext<OpenPickupRequest | null>(null)

export function UniversalPickupRequestTrigger({
  children = "New Pickup Request",
  className,
  variant = "default",
  size = "default",
  onClick,
}: {
  children?: ReactNode
  className?: string
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link"
  size?: "default" | "sm" | "lg"
  onClick?: () => void
}) {
  const openPickupRequest = useContext(PickupRequestContext)
  const [pending, setPending] = useState(false)

  if (!openPickupRequest)
    throw new Error("UniversalPickupRequestTrigger must be inside its provider.")

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={async () => {
        onClick?.()
        setPending(true)
        try {
          await openPickupRequest()
        } finally {
          setPending(false)
        }
      }}
    >
      {pending ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
          Checking account…
        </>
      ) : (
        children
      )}
    </Button>
  )
}

export function UniversalPickupRequestProvider({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [customerName, setCustomerName] = useState("")
  const [options, setOptions] = useState<PickupOptions | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [discardPrompt, setDiscardPrompt] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const loadOptions = useCallback(async () => {
    setLoading(true)
    setLoadError("")
    setOptions(null)
    try {
      const result = await loadPickupOptionsForDialog()
      if (result.success) setOptions(result.data)
      else setLoadError(result.message)
    } catch {
      setLoadError("The pickup service could not be reached. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  const openPickupRequest = useCallback(async () => {
    let access: Awaited<ReturnType<typeof getPickupDialogAccess>>
    try {
      access = await getPickupDialogAccess()
    } catch {
      setOpen(true)
      setLoadError("We couldn't verify your customer session. Please retry or sign in again.")
      return
    }
    if (access.status === "anonymous") {
      const returnTo = new URL(window.location.href)
      returnTo.searchParams.set("openPickupRequest", "1")
      router.push(
        `/login?returnTo=${encodeURIComponent(`${returnTo.pathname}${returnTo.search}${returnTo.hash}`)}`
      )
      return
    }
    if (access.status === "forbidden") {
      router.push(access.destination)
      return
    }
    setCustomerName(access.name)
    setOpen(true)
    setDiscardPrompt(false)
    await loadOptions()
  }, [loadOptions, router])

  useEffect(() => {
    const returnUrl = new URL(window.location.href)
    if (returnUrl.searchParams.get("openPickupRequest") !== "1") return
    returnUrl.searchParams.delete("openPickupRequest")
    window.history.replaceState(
      window.history.state,
      "",
      `${returnUrl.pathname}${returnUrl.search}${returnUrl.hash}`
    )
    window.setTimeout(() => void openPickupRequest(), 0)
  }, [openPickupRequest])

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setOpen(true)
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
    <PickupRequestContext.Provider value={openPickupRequest}>
      {children}
      <Dialog open={open} onOpenChange={handleOpenChange}>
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
                <AlertTitle>
                  {!options.categories.length && !options.serviceAreas.length
                    ? "Pickup service is awaiting setup"
                    : !options.categories.length
                      ? "No waste categories are available for pickup"
                      : "No service areas are open for pickup"}
                </AlertTitle>
                <p className="mt-1 text-sm">
                  {!options.categories.length
                    ? "No collection fees have been approved for the available service areas. Check again after the collection team publishes a fee."
                    : "The collection team needs to confirm coverage before you can choose a pickup location."}
                </p>
                <Button type="button" variant="outline" className="mt-3" onClick={() => void loadOptions()}>
                  Check availability again
                </Button>
              </Alert>
            )}
            {!loading && options?.categories.length && options.serviceAreas.length ? (
              <PickupForm
                options={options}
                customerName={customerName}
                onDirtyChange={setDirty}
                onSubmittingChange={setPending}
                onSubmitted={() => { setSubmitted(true); router.refresh() }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </PickupRequestContext.Provider>
  )
}
