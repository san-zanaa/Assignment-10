"use client"

import { useState } from "react"
import { Loader2, LogOut } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"

export function SignOutButton({
  className,
  label = "Sign out",
}: {
  className?: string
  label?: string
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function handleSignOut() {
    if (pending) return
    setPending(true)
    setError(false)
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setError(true)
        return
      }
      window.location.replace("/login")
    } catch {
      setError(true)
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
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          Sign out failed. Try again.
        </p>
      )}
    </div>
  )
}
