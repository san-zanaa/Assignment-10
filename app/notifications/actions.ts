"use server"

import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications"
import { getSessionRole } from "@/lib/session"

async function roleOrThrow() {
  const role = await getSessionRole()
  if (!role) throw new Error("Your session has expired. Sign in again.")
  return role
}

export async function loadNotifications(page = 1, pageSize = 20) {
  return getNotifications(await roleOrThrow(), page, pageSize)
}

export async function loadUnreadNotificationCount() {
  return getUnreadNotificationCount(await roleOrThrow())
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
