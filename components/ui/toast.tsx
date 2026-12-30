"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type ToastKind = "success" | "error" | "warning" | "info"
type ToastMessage = { id: string; message: string; kind: ToastKind }
const eventName = "ecocycle:toast"
const redirectKey = "ecocycle:redirect-toast"

export function toast(message: string, kind: ToastKind = "info") {
  if (!message || typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(eventName, { detail: { message, kind } }))
}

export function actionFailure(): { success: false; message: string } {
  return { success: false, message: "The action could not be completed. Check your connection and try again." }
}

export function toastAfterNavigation(message: string, kind: ToastKind = "success") {
  try { sessionStorage.setItem(redirectKey, JSON.stringify({ message, kind })) } catch { /* Navigation still works without storage. */ }
}

const appearances = {
  success: { icon: CheckCircle2, color: "text-success" },
  error: { icon: AlertCircle, color: "text-destructive" },
  warning: { icon: AlertTriangle, color: "text-warning" },
  info: { icon: Info, color: "text-primary" },
}

function ToastItem({ item, dismiss }: { item: ToastMessage; dismiss: (id: string) => void }) {
  const [leaving, setLeaving] = useState(false)
  const close = useCallback(() => setLeaving(true), [])
  useEffect(() => {
    const timer = window.setTimeout(close, item.kind === "error" ? 8000 : 5000)
    return () => window.clearTimeout(timer)
  }, [close, item.kind])
  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => dismiss(item.id), 180)
    return () => window.clearTimeout(timer)
  }, [dismiss, item.id, leaving])
  const { icon: Icon, color } = appearances[item.kind]
  return (
    <div role={item.kind === "error" ? "alert" : "status"} className={cn("toast-item pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-lg", leaving && "toast-item-exit")}>
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", color)} />
      <p className="min-w-0 flex-1 text-sm leading-5 font-medium break-words">{item.message}</p>
      <button type="button" onClick={close} aria-label="Dismiss notification" className="-m-1 rounded-md p-1 text-muted-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><X aria-hidden="true" className="size-4" /></button>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([])
  const sequence = useRef(0)
  const dismiss = useCallback((id: string) => setItems(previous => previous.filter(item => item.id !== id)), [])
  useLayoutEffect(() => {
    function add(message: string, kind: ToastKind) {
      sequence.current += 1
      const id = String(sequence.current)
      setItems(previous => previous.some(item => item.message === message && item.kind === kind) ? previous : [...previous, { id, message, kind }])
    }
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; kind: ToastKind }>).detail
      if (detail?.message && detail.kind in appearances) add(detail.message, detail.kind)
    }
    window.addEventListener(eventName, listener)
    try {
      const saved = sessionStorage.getItem(redirectKey)
      sessionStorage.removeItem(redirectKey)
      if (saved) {
        const data = JSON.parse(saved) as { message?: unknown; kind?: unknown }
        if (typeof data.message === "string" && typeof data.kind === "string" && data.kind in appearances) add(data.message, data.kind as ToastKind)
      }
    } catch { /* Ignore unavailable storage or invalid persisted data. */ }
    return () => window.removeEventListener(eventName, listener)
  }, [])
  return <>{children}<div aria-label="Notifications" className="pointer-events-none fixed inset-x-0 top-[max(4.5rem,env(safe-area-inset-top))] z-[100] mx-auto flex max-h-[calc(100dvh-5rem)] w-full max-w-md flex-col gap-2 overflow-y-auto px-4 sm:top-[max(5rem,env(safe-area-inset-top))]">{items.map(item => <ToastItem key={item.id} item={item} dismiss={dismiss} />)}</div></>
}

export function ActionToast({ message, kind }: { message?: string | null; kind: ToastKind }) {
  const previous = useRef<string | null>(null)
  useEffect(() => {
    if (!message) { previous.current = null; return }
    const key = `${kind}:${message}`
    if (previous.current !== key) { previous.current = key; toast(message, kind) }
  }, [message, kind])
  return null
}
