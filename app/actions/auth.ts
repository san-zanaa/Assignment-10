"use server"

import { getSessionRole } from "@/lib/session"

export async function getAuthenticatedRole() {
  return getSessionRole()
}
