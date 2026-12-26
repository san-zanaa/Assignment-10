"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

/** "Go Back" action for the 404 page — uses browser history when available. */
export function NotFoundGoBack() {
  const router = useRouter()

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="border-primary/25 bg-card font-bold text-primary transition-transform duration-200 hover:-translate-y-0.5 hover:bg-secondary hover:text-secondary-foreground motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      onClick={() => {
        if (window.history.length > 1) {
          router.back()
        } else {
          router.push("/")
        }
      }}
    >
      <ArrowLeft aria-hidden="true" />
      Go Back
    </Button>
  )
}
