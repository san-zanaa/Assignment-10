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
  accountLink,
  action,
}: {
  links: readonly NavigationLink[]
  accountLink?: NavigationLink
  action?: NavigationLink
}) {
  const [open, setOpen] = useState(false)
  return (
    <header className="border-b bg-card">
      <div className="page-container flex min-h-20 items-center justify-between gap-4 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Brand className="text-primary" />
        <nav
          aria-label="Main navigation"
          className="hidden items-center justify-center lg:flex"
        >
          <NavigationLinks links={links} />
        </nav>
        <nav
          aria-label="Account navigation"
          className="hidden items-center justify-end gap-2 lg:flex"
        >
          {accountLink && (
            <Link
              href={accountLink.href}
              className={buttonVariants({ variant: "ghost" })}
            >
              {accountLink.label}
            </Link>
          )}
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
              <DialogTitle>EcoCycle navigation</DialogTitle>
              <DialogDescription className="sr-only">
                Choose a page to visit.
              </DialogDescription>
              <nav aria-label="Mobile navigation" className="mt-6 space-y-3">
                <NavigationLinks
                  links={links}
                  className="flex-col"
                  onNavigate={() => setOpen(false)}
                />
                {accountLink && (
                  <Link
                    href={accountLink.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full"
                    )}
                  >
                    {accountLink.label}
                  </Link>
                )}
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
