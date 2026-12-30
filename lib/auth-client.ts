import { createAuthClient } from "better-auth/react"
import { toastAfterNavigation } from "@/components/ui/toast"

// Single shared client for the Better Auth HTTP API. The browser resolves it
// against the app origin, so no server-only configuration is required.
export const authClient = createAuthClient()

export async function signOutToLogin() {
  const result = await authClient.signOut()
  if (result.error) throw new Error("Sign out failed. Try again.")
  toastAfterNavigation("You have signed out.")
  window.location.replace("/login")
}
