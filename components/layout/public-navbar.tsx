"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu } from "lucide-react"
import { Brand } from "./brand"
import { NavigationLinks, type NavigationLink } from "./navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function PublicNavbar({
  links,
  action,
}: {
  links: readonly NavigationLink[]
  action?: NavigationLink
}) {
  const [open, setOpen] = useState(false)
  return (
    <header className="border-b bg-card">
      <div className="page-container flex min-h-18 items-center justify-between gap-4 py-3">
        <Brand className="text-primary" />
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-4 lg:flex"
        >
          <NavigationLinks links={links} />
          {action && (
            <Link href={action.href} className={buttonVariants()}>
              {action.label}
            </Link>
          )}
        </nav>
        <div className="lg:hidden">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              aria-label="Open navigation"
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <Menu aria-hidden="true" className="size-5" />
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Navigation</DialogTitle>
              <DialogDescription className="sr-only">
                Choose a page to visit.
              </DialogDescription>
              <nav aria-label="Mobile navigation" className="mt-6 space-y-3">
                <NavigationLinks
                  links={links}
                  className="flex-col"
                  onNavigate={() => setOpen(false)}
                />
                {action && (
                  <Link
                    href={action.href}
                    onClick={() => setOpen(false)}
                    className={cn(buttonVariants(), "w-full")}
                  >
                    {action.label}
                  </Link>
                )}
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  )
}
