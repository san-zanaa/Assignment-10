"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { Bell, Check, LoaderCircle } from "lucide-react"
import {
  loadNotifications,
  loadUnreadNotificationCount,
  markOneNotificationRead,
} from "@/app/notifications/actions"
import type { NotificationRecord } from "@/lib/notifications"
import type { AppRole } from "@/lib/roles"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/toast"
import { DemoBadge } from "@/components/ui/demo-badge"

const notificationPaths: Record<AppRole, string> = {
  customer: "/dashboard/notifications",
  operator: "/operator/notifications",
  admin: "/admin/notifications",
}

function notificationHref(role: AppRole, notification: NotificationRecord) {
  if (!notification.relatedRequestNumber) return notificationPaths[role]
  const request = encodeURIComponent(notification.relatedRequestNumber)
  if (role === "admin") return `/admin/requests/${request}`
  if (role === "operator") return `/operator/requests/${request}`
  return `/dashboard/my-requests/${request}`
}

function relativeTime(value: string) {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return "Recently"
  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const absolute = Math.abs(seconds)
  const [amount, unit] = absolute < 60
    ? [seconds, "second"]
    : absolute < 3600
      ? [Math.round(seconds / 60), "minute"]
      : absolute < 86400
        ? [Math.round(seconds / 3600), "hour"]
        : [Math.round(seconds / 86400), "day"]
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(amount, unit as Intl.RelativeTimeFormatUnit)
}

export function NotificationBell({ role }: { role: AppRole }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [unread, setUnread] = useState(0)
  const root = useRef<HTMLDivElement>(null)

  const refreshCount = useCallback(async () => {
    try {
      const result = await loadUnreadNotificationCount()
      if ("error" in result) {
        setUnread(0)
        setItems([])
        setError(result.error === "unauthenticated"
          ? "Your session expired. Sign in again to view notifications."
          : "Your account cannot view these notifications.")
        return
      }
      setError("")
      setUnread(result.data.unreadCount)
    } catch {
      // Keep the last known count during a transient request failure.
    }
  }, [])

  const refreshItems = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await loadNotifications(1, 5)
      if ("error" in result) {
        setItems([])
        setUnread(0)
        setError(result.error === "unauthenticated"
          ? "Your session expired. Sign in again to view notifications."
          : "Your account cannot view these notifications.")
        return
      }
      setItems(result.data.notifications)
      setUnread(result.data.unreadCount)
    } catch {
      setError("Notifications are temporarily unavailable.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const first = window.setTimeout(() => void refreshCount(), 0)
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshCount()
    }, 60_000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [refreshCount])

  useEffect(() => {
    if (!open) return
    const first = window.setTimeout(() => void refreshItems(), 0)
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshItems()
    }, 60_000)
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener("keydown", escape)
    document.addEventListener("pointerdown", outside)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
      document.removeEventListener("keydown", escape)
      document.removeEventListener("pointerdown", outside)
    }
  }, [open, refreshItems])

  async function markRead(notification: NotificationRecord) {
    if (notification.isRead) return
    try {
      await markOneNotificationRead(notification.id)
      toast("Notification marked as read.", "success")
      setItems((current) => current.map((item) => item.id === notification.id ? { ...item, isRead: true } : item))
      setUnread((current) => Math.max(0, current - 1))
    } catch {
      toast("Could not mark this notification as read. Try again.", "error")
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls="notification-dropdown"
        onClick={() => setOpen((value) => !value)}
        className={cn(buttonVariants({ variant: "outline", size: "icon" }), "relative shrink-0")}
      >
        <Bell aria-hidden="true" className="size-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <section id="notification-dropdown" aria-label="Recent notifications" className="absolute top-full right-0 z-50 mt-2 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 className="text-sm font-extrabold">Notifications</h2>
            <Link href={notificationPaths[role]} onClick={() => setOpen(false)} className="text-xs font-bold text-primary underline-offset-4 hover:underline">View all</Link>
          </div>
          {error && <p role="alert" className="px-4 py-3 text-sm text-destructive">{error}</p>}
          {loading ? (
            <p role="status" className="flex items-center gap-2 px-4 py-5 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Loading notifications…</p>
          ) : items.length ? (
            <ul className="max-h-[min(24rem,65svh)] overflow-y-auto divide-y">
              {items.map((item) => (
                <li key={item.id} className={cn("px-4 py-3", !item.isRead && "bg-secondary/60")}>
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.isRead ? "bg-border" : "bg-primary")} />
                    <div className="min-w-0 flex-1">
                      <Link href={notificationHref(role, item)} onClick={() => { void markRead(item); setOpen(false) }} className="block rounded-sm focus-visible:outline-2 focus-visible:outline-primary">
                        <p className="text-sm font-bold">{item.title}<DemoBadge record={item} /></p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.message}</p>
                        <time dateTime={item.createdAt} className="mt-2 block text-[11px] text-muted-foreground">{relativeTime(item.createdAt)}</time>
                      </Link>
                    </div>
                    {!item.isRead && <button type="button" aria-label={`Mark ${item.title} as read`} onClick={() => void markRead(item)} className="rounded-md p-1.5 text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"><Check aria-hidden="true" className="size-4" /></button>}
                  </div>
                </li>
              ))}
            </ul>
          ) : !error ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">You’re all caught up.</p>
          ) : null}
          <div className="border-t p-2">
            <Link href={notificationPaths[role]} onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-full")}>Open notification center</Link>
          </div>
        </section>
      )}
    </div>
  )
}
