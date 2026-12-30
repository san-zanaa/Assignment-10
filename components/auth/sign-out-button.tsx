"use client"

import { useState } from "react"
import { Loader2, LogOut } from "lucide-react"
import { signOutToLogin } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"

export function SignOutButton({
  className,
  label = "Sign out",
}: {
  className?: string
  label?: string
}) {
  const [pending, setPending] = useState(false)

  async function handleSignOut() {
    if (pending) return
    setPending(true)
    try {
      await signOutToLogin()
    } catch {
      toast("Sign out failed. Try again.", "error")
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={handleSignOut}
        className={className}
      >
        {pending ? (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        {label}
      </Button>
    </div>
  )
}
