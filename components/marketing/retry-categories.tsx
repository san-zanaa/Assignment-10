"use client"

import { Button } from "@/components/ui/button"

export function RetryCategories() {
  return (
    <Button variant="outline" onClick={() => window.location.reload()}>
      Reload categories
    </Button>
  )
}
