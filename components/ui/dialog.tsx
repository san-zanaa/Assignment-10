"use client"

import { Dialog as Primitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { buttonVariants } from "./button"

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close

export function DialogContent({
  className,
  children,
  ...props
}: Omit<Primitive.Popup.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Portal>
      <Primitive.Backdrop className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm" />
      <Primitive.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
        <Primitive.Popup
          className={cn(
            "relative my-auto w-full max-w-lg rounded-xl border bg-card p-6 pr-12 text-card-foreground shadow-lg",
            className
          )}
          {...props}
        >
          <Primitive.Close
            aria-label="Close dialog"
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "absolute top-3 right-3 rounded-xl border border-forest/10 bg-warm-white text-muted-foreground hover:bg-cream sm:top-4 sm:right-4"
            )}
          >
            <X aria-hidden="true" />
          </Primitive.Close>
          {children}
        </Primitive.Popup>
      </Primitive.Viewport>
    </Primitive.Portal>
  )
}

export function DialogTitle({
  className,
  ...props
}: Omit<Primitive.Title.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Title
      className={cn("text-xl font-bold", className)}
      {...props}
    />
  )
}

export function DialogDescription({
  className,
  ...props
}: Omit<Primitive.Description.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Description
      className={cn("mt-2 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}
