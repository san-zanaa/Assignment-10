import type { ComponentProps } from "react"
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react"
import { cn } from "@/lib/utils"

const appearances = {
  info: { icon: Info, className: "bg-secondary text-secondary-foreground" },
  success: { icon: CheckCircle2, className: "bg-success-surface text-success" },
  warning: {
    icon: AlertTriangle,
    className: "bg-warning-surface text-warning",
  },
  danger: {
    icon: AlertCircle,
    className: "bg-danger-surface text-destructive",
  },
}

export function Alert({
  variant = "info",
  className,
  children,
  ...props
}: ComponentProps<"div"> & { variant?: keyof typeof appearances }) {
  const { icon: Icon, className: appearance } = appearances[variant]
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg p-4 text-sm",
        appearance,
        className
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  )
}

export function AlertTitle({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("font-bold", className)} {...props} />
}
