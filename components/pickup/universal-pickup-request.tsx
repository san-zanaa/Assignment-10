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
import { Select } from "@/components/ui/select"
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
      {pending ? <><Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> Checking account…</> : children}
    </Button>
  )
}

export function UniversalPickupRequestProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [customerName, setCustomerName] = useState("")
  const [loadError, setLoadError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [discardPrompt, setDiscardPrompt] = useState(false)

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
      router.push(`/login?returnTo=${encodeURIComponent(`${returnTo.pathname}${returnTo.search}${returnTo.hash}`)}`)
      return
    }
    if (access.status === "forbidden") {
      router.push(access.destination)
      return
    }
    setCustomerName(access.name)
    setLoadError("")
    setDirty(false)
    setOpen(true)
    setDiscardPrompt(false)
  }, [router])

  useEffect(() => {
    const returnUrl = new URL(window.location.href)
    if (returnUrl.searchParams.get("openPickupRequest") !== "1") return
    returnUrl.searchParams.delete("openPickupRequest")
    window.history.replaceState(window.history.state, "", `${returnUrl.pathname}${returnUrl.search}${returnUrl.hash}`)
    window.setTimeout(() => void openPickupRequest(), 0)
  }, [openPickupRequest])

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) { setOpen(true); return }
    if (pending) return
    if (dirty) { setDiscardPrompt(true); return }
    setOpen(false)
    setDiscardPrompt(false)
  }

  return (
    <PickupRequestContext.Provider value={openPickupRequest}>
      {children}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[96dvh] max-w-5xl overflow-y-auto rounded-3xl border-forest/10 bg-warm-white p-5 pr-12 shadow-2xl sm:p-8">
          <p className="text-[11px] font-extrabold tracking-[0.2em] text-leaf uppercase">New collection</p>
          <DialogTitle className="mt-1 font-serif text-3xl font-medium tracking-tight text-forest sm:text-4xl">Request a pickup</DialogTitle>
          <DialogDescription className="max-w-2xl">Tell us what you have, choose a preferred time, and review your estimated collection fee.</DialogDescription>
          {discardPrompt && <Alert variant="warning" className="mt-4">
            <AlertTitle>Discard this pickup request?</AlertTitle>
            <p className="mt-1 text-sm">Your entered details will be cleared if you close this dialog.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setDiscardPrompt(false)}>Keep editing</Button>
              <Button type="button" size="sm" variant="destructive" onClick={() => { setDirty(false); setOpen(false); setDiscardPrompt(false) }}>Discard and close</Button>
            </div>
          </Alert>}
          {loadError ? <Alert variant="danger">{loadError}</Alert> : <PickupRequestPanel
            customerName={customerName}
            onDirtyChange={setDirty}
            onSubmittingChange={setPending}
            onSubmitted={() => router.refresh()}
          />}
        </DialogContent>
      </Dialog>
    </PickupRequestContext.Provider>
  )
}

export function PickupRequestPanel({
  customerName,
  onDirtyChange,
  onSubmittingChange,
  onSubmitted,
}: {
  customerName: string
  onDirtyChange?: (dirty: boolean) => void
  onSubmittingChange?: (pending: boolean) => void
  onSubmitted?: () => void
}) {
  const router = useRouter()
  const [options, setOptions] = useState<PickupOptions | null>(null)
  const [areaId, setAreaId] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const loadOptions = useCallback(async (selectedId = "") => {
    setLoading(true)
    setLoadError("")
    setAreaId(selectedId)
    setOptions((previous) => previous && selectedId ? { ...previous, categories: [] } : null)
    try {
      const result = await loadPickupOptionsForDialog(selectedId)
      if (result.success) setOptions(result.data)
      else setLoadError(result.message)
    } catch {
      setLoadError("The pickup service could not be reached. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadOptions() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadOptions])

  return <div className="mt-5 min-w-0">
    {!submitted && !!options?.serviceAreas.length && <label className="mb-4 grid gap-2 text-sm font-semibold">
      Service area
      <Select id="serviceAreaId" value={areaId} disabled={loading || pending || dirty} onChange={(event) => void loadOptions(event.target.value)}>
        <option value="">Select your service area</option>
        {options.serviceAreas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
      </Select>
      {dirty && <span className="text-xs font-normal text-muted-foreground">Your selected area is locked while you edit this request.</span>}
    </label>}
    {loading && <div role="status" className="flex min-h-36 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /> Loading active waste categories and service areas…</div>}
    {!loading && loadError && <Alert variant="danger">
      <AlertTitle>Pickup options unavailable</AlertTitle>
      <p className="mt-1 text-sm">{loadError}</p>
      <Button type="button" variant="outline" className="mt-3" onClick={() => void loadOptions(areaId)}>Retry loading options</Button>
    </Alert>}
    {!loading && !loadError && options && !options.serviceAreas.length && <Alert>
      <AlertTitle>No active service areas are available</AlertTitle>
      <p className="mt-1 text-sm">An Admin needs to activate and verify service areas before customers can request collection.</p>
      <Button type="button" variant="outline" className="mt-3" onClick={() => void loadOptions(areaId)}>Check availability again</Button>
    </Alert>}
    {!loading && !loadError && options && areaId && !options.categories.length && <Alert>
      <AlertTitle>No published collection fees for this area</AlertTitle>
      <p className="mt-1 text-sm">There are no active categories with an Admin-approved collection fee for {options.serviceAreas.find((area) => area.id === areaId)?.name ?? "this service area"}. An Admin must configure and publish a collection fee in Waste categories.</p>
      <Button type="button" variant="outline" className="mt-3" onClick={() => void loadOptions(areaId)}>Check availability again</Button>
    </Alert>}
    {!loading && !loadError && areaId && options?.categories.length && options.serviceAreas.length ? <PickupForm
      key={areaId}
      serviceAreaId={areaId}
      options={options}
      customerName={customerName}
      onDirtyChange={(value) => { setDirty(value); onDirtyChange?.(value) }}
      onSubmittingChange={(value) => { setPending(value); onSubmittingChange?.(value) }}
      onSubmitted={() => {
        setSubmitted(true)
        onDirtyChange?.(false)
        if (onSubmitted) onSubmitted()
        else router.refresh()
      }}
    /> : null}
  </div>
}
