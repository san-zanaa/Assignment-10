import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

export const fieldControlClass =
  "w-full min-w-0 rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive"

type ControlProps = {
  id: string
  required?: boolean
  "aria-invalid": boolean
  "aria-describedby"?: string
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  id: string
  label: ReactNode
  hint?: string
  error?: string
  required?: boolean
  children: (controlProps: ControlProps) => ReactNode
}) {
  const describedBy =
    [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ") ||
    undefined
  return (
    <div className={cn("grid gap-1.5", className)} {...props}>
      <label htmlFor={id} className="text-label">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            *
          </span>
        )}
      </label>
      {children({
        id,
        required,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })}
      {hint && (
        <p id={id + "-hint"} className="text-caption">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={id + "-error"}
          role="alert"
          className="text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  )
}
