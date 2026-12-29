"use server"

import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications"
import { ApiRequestError } from "@/lib/customer-api"
import { getSessionRole } from "@/lib/session"

export type NotificationLoadResult<T> =
  | { data: T }
  | { error: "unauthenticated" | "forbidden" }

async function roleOrThrow() {
  const role = await getSessionRole()
  if (!role) throw new Error("Your session has expired. Sign in again.")
  return role
}

export async function loadNotifications(page = 1, pageSize = 20) {
  const role = await getSessionRole()
  if (!role) return { error: "unauthenticated" } as const
  try {
    return { data: await getNotifications(role, page, pageSize) } as const
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401)
      return { error: "unauthenticated" } as const
    if (error instanceof ApiRequestError && error.status === 403)
      return { error: "forbidden" } as const
    throw error
  }
}

export async function loadUnreadNotificationCount() {
  const role = await getSessionRole()
  if (!role) return { error: "unauthenticated" } as const
  try {
    return { data: await getUnreadNotificationCount(role) } as const
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401)
      return { error: "unauthenticated" } as const
    if (error instanceof ApiRequestError && error.status === 403)
      return { error: "forbidden" } as const
    throw error
  }
}

export async function markOneNotificationRead(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("Invalid notification ID.")
  return markNotificationRead(await roleOrThrow(), id)
}

export async function markEveryNotificationRead() {
  return markAllNotificationsRead(await roleOrThrow())
}

export async function removeNotification(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Error("Invalid notification ID.")
  return deleteNotification(await roleOrThrow(), id)
}
