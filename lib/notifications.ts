import { customerApi, readApiData } from "@/lib/customer-api"
import type { AppRole } from "@/lib/roles"

export type NotificationRecord = {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  isDemo?: boolean
  createdAt: string
  relatedRequestNumber?: string
}

export type NotificationList = {
  notifications: NotificationRecord[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  unreadCount: number
}

const endpoints: Record<AppRole, string> = {
  customer: "/api/customer/notifications",
  operator: "/api/operator/notifications",
  admin: "/api/admin/notifications",
}

export async function getNotifications(role: AppRole, page = 1, pageSize = 20) {
  const endpoint = endpoints[role]
  const response = await customerApi(
    `${endpoint}?${new URLSearchParams({ page: String(page), pageSize: String(pageSize) })}`
  )
  return readApiData<NotificationList>(response)
}

export async function getUnreadNotificationCount(role: AppRole) {
  const response = await customerApi(`${endpoints[role]}/unread-count`)
  return readApiData<{ unreadCount: number }>(response)
}

export async function markNotificationRead(role: AppRole, id: string) {
  const response = await customerApi(`${endpoints[role]}/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  })
  return readApiData<{ notification: NotificationRecord }>(response)
}

export async function markAllNotificationsRead(role: AppRole) {
  const response = await customerApi(`${endpoints[role]}/read-all`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  })
  return readApiData<{ updatedCount: number }>(response)
}

export async function deleteNotification(role: AppRole, id: string) {
  const response = await customerApi(`${endpoints[role]}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  return readApiData<{ deleted: boolean }>(response)
}
