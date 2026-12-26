"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"

export function GoogleSignInButton({
  returnTo,
  errorCallbackURL,
}: {
  returnTo?: string
  errorCallbackURL: string
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    if (pending) return
    setPending(true)
    setError(null)
    try {
      const callbackURL = new URL("/auth/complete", window.location.origin)
      if (returnTo) callbackURL.searchParams.set("returnTo", returnTo)
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackURL.toString(),
        errorCallbackURL,
      })
      if (result.error) {
        setError("Google sign-in could not start. Please try again.")
        setPending(false)
      }
    } catch {
      setError("Google sign-in could not start. Please try again.")
      setPending(false)
    }
  }

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="min-h-12 w-full"
        disabled={pending}
        onClick={signIn}
      >
        {pending ? (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.6 0 10.3-1.9 13.7-5.1l-6.6-5.1c-1.8 1.2-4.1 2-7.1 2-5.4 0-10-3.7-11.6-8.6H5.6v5.3A20.7 20.7 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.4 27.2a12.4 12.4 0 0 1 0-6.4v-5.3H5.6a20 20 0 0 0 0 17l6.8-5.3Z"
      />
      <path
        fill="#EA4335"
        d="M24 12.2c3.1 0 5.9 1.1 8.1 3.2l6-6C34.3 6 29.6 4 24 4A20.7 20.7 0 0 0 5.6 15.5l6.8 5.3c1.6-4.9 6.2-8.6 11.6-8.6Z"
      />
    </svg>
  )
}
