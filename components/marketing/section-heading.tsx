import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function SectionHeading({
  title,
  description,
  eyebrow,
  className,
  children,
}: {
  title: string
  description?: string
  eyebrow?: string
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      data-reveal=""
      className={cn(
        "mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-2 text-label tracking-widest text-primary uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="text-3xl text-balance sm:text-4xl">{title}</h2>
        {description && (
          <p className="mt-3 max-w-xl text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  )
}

export function PageIntro({
  title,
  description,
  eyebrow,
}: {
  title: string
  description: string
  eyebrow?: string
}) {
  return (
    <section className="page-intro border-b bg-secondary">
      <div className="hero-entrance page-container py-14 sm:py-20">
        {eyebrow && (
          <p className="mb-3 text-label tracking-widest text-primary uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-3xl text-display text-balance">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-secondary-foreground">
          {description}
        </p>
      </div>
    </section>
  )
}
