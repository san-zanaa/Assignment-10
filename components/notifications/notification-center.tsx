"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Bell, CheckCheck, LoaderCircle, Trash2 } from "lucide-react"
import {
  loadNotifications,
  markEveryNotificationRead,
  markOneNotificationRead,
  removeNotification,
} from "@/app/notifications/actions"
import type { NotificationList, NotificationRecord } from "@/lib/notifications"
import type { AppRole } from "@/lib/roles"
import { Alert } from "@/components/ui/alert"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { DemoBadge } from "@/components/ui/demo-badge"

function relativeTime(value: string) {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return "Recently"
  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const absolute = Math.abs(seconds)
  const amount = absolute < 60 ? seconds : absolute < 3600 ? Math.round(seconds / 60) : absolute < 86400 ? Math.round(seconds / 3600) : Math.round(seconds / 86400)
  const unit: Intl.RelativeTimeFormatUnit = absolute < 60 ? "second" : absolute < 3600 ? "minute" : absolute < 86400 ? "hour" : "day"
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(amount, unit)
}

function notificationHref(role: AppRole, item: NotificationRecord) {
  if (!item.relatedRequestNumber) return null
  const request = encodeURIComponent(item.relatedRequestNumber)
  if (role === "admin") return `/admin/requests/${request}`
  if (role === "operator") return `/operator/requests/${request}`
  return `/dashboard/my-requests/${request}`
}

export function NotificationCenter({ role }: { role: AppRole }) {
  const [data, setData] = useState<NotificationList | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState("")

  const refresh = useCallback(async (nextPage: number) => {
    setLoading(true)
    setError("")
    try {
      const result = await loadNotifications(nextPage, 20)
      if ("error" in result) {
        setData(null)
        setError(result.error === "unauthenticated"
          ? "Your session expired. Sign in again to view notifications."
          : "Your account cannot view these notifications.")
        return
      }
      setData(result.data)
    } catch {
      setError("Notifications are temporarily unavailable. Check your connection and retry.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const first = window.setTimeout(() => void refresh(page), 0)
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh(page)
    }, 60_000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [page, refresh])

  async function markRead(item: NotificationRecord) {
    setPending(item.id)
    setError("")
    try {
      await markOneNotificationRead(item.id)
      toast("Notification marked as read.", "success")
      setData((current) => current ? {
        ...current,
        unreadCount: Math.max(0, current.unreadCount - (item.isRead ? 0 : 1)),
        notifications: current.notifications.map((row) => row.id === item.id ? { ...row, isRead: true } : row),
      } : current)
    } catch {
      toast("Could not update this notification. Try again.", "error")
    } finally {
      setPending(null)
    }
  }

  async function markAllRead() {
    setPending("all")
    setError("")
    try {
      await markEveryNotificationRead()
      toast("Notifications marked as read.", "success")
      setData((current) => current ? { ...current, unreadCount: 0, notifications: current.notifications.map((item) => ({ ...item, isRead: true })) } : current)
    } catch {
      toast("Could not update notifications. Try again.", "error")
    } finally {
      setPending(null)
    }
  }

  async function remove(item: NotificationRecord) {
    setPending(item.id)
    setError("")
    try {
      await removeNotification(item.id)
      toast("Notification deleted.", "success")
      setData((current) => current ? {
        ...current,
        total: Math.max(0, current.total - 1),
        unreadCount: Math.max(0, current.unreadCount - (item.isRead ? 0 : 1)),
        notifications: current.notifications.filter((row) => row.id !== item.id),
      } : current)
    } catch {
      toast("Could not delete this notification. Try again.", "error")
    } finally {
      setPending(null)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Notifications</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{data?.unreadCount ?? 0} unread</p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={loading || pending !== null || !data?.unreadCount} onClick={() => void markAllRead()}>
          {pending === "all" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <CheckCheck aria-hidden="true" className="size-4" />}
          Mark all read
        </Button>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="danger" role="alert" className="mb-4">{error}<button type="button" className="ml-2 font-bold underline" onClick={() => void refresh(page)}>Retry</button></Alert>}
        {loading && !data ? (
          <div role="status" className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Loading notifications…</div>
        ) : data?.notifications.length ? (
          <>
            <ul className="divide-y rounded-xl border">
              {data.notifications.map((item) => {
                const href = notificationHref(role, item)
                return (
                  <li key={item.id} className={cn("flex items-start gap-3 p-4 sm:gap-4", !item.isRead && "bg-secondary/40")}>
                    <span aria-hidden="true" className={cn("mt-2 size-2 shrink-0 rounded-full", item.isRead ? "bg-border" : "bg-primary")} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{item.title}<DemoBadge record={item} /></p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
                        {href && <Link className="font-bold text-primary underline-offset-4 hover:underline" href={href}>View pickup</Link>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {!item.isRead && <button type="button" disabled={pending !== null} aria-label={`Mark ${item.title} as read`} onClick={() => void markRead(item)} className="rounded-md p-2 text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">{pending === item.id ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <CheckCheck aria-hidden="true" className="size-4" />}</button>}
                      <button type="button" disabled={pending !== null} aria-label={`Delete ${item.title}`} onClick={() => void remove(item)} className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><Trash2 aria-hidden="true" className="size-4" /></button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {data.totalPages > 1 && <nav aria-label="Notification pages" className="mt-4 flex items-center justify-between gap-3"><Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</Button><span className="text-sm text-muted-foreground">Page {page} of {data.totalPages}</span><Button variant="outline" size="sm" disabled={page >= data.totalPages || loading} onClick={() => setPage((current) => current + 1)}>Next</Button></nav>}
          </>
        ) : !error ? (
          <div className="grid justify-items-center gap-2 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-secondary text-primary"><Bell aria-hidden="true" className="size-5" /></span>
            <p className="font-bold">You’re all caught up</p>
            <p className="max-w-sm text-sm text-muted-foreground">New pickup and account updates will appear here.</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
