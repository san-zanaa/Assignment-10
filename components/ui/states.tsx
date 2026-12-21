import type { ComponentProps, ReactNode } from "react"
import {
  AlertCircle,
  Inbox,
  Leaf,
  LockKeyhole,
  ShieldAlert,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-lg bg-muted motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  )
}

export function LoadingState({
  label = "Loading",
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center gap-4 py-12 text-muted-foreground",
        className
      )}
    >
      <Leaf
        aria-hidden="true"
        className="size-8 animate-pulse text-primary motion-reduce:animate-none"
      />
      <p className="text-sm font-semibold">{label}</p>
      <div aria-hidden="true" className="grid w-full max-w-xs gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  )
}

type StateProps = {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

function State({
  title,
  description,
  action,
  className,
  icon: Icon,
  tone = "neutral",
}: StateProps & { icon: LucideIcon; tone?: "neutral" | "danger" }) {
  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-12 text-center",
        className
      )}
    >
      <span
        className={cn(
          "grid size-16 place-items-center rounded-2xl",
          tone === "danger"
            ? "bg-danger-surface text-destructive"
            : "bg-secondary text-secondary-foreground"
        )}
      >
        <Icon aria-hidden="true" className="size-8" />
      </span>
      <h2 className="text-xl font-bold">{title}</h2>
      {description && (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>
      )}
    </section>
  )
}

export function EmptyState(props: StateProps) {
  return <State icon={Inbox} {...props} />
}

export function ErrorState(props: StateProps) {
  return (
    <div role="alert">
      <State icon={AlertCircle} tone="danger" {...props} />
    </div>
  )
}

export function UnauthorizedState({
  title = "Sign in required",
  description = "Please sign in to continue.",
  ...props
}: Partial<StateProps>) {
  return (
    <State
      icon={LockKeyhole}
      title={title}
      description={description}
      {...props}
    />
  )
}

export function AccessDeniedState({
  title = "Access denied",
  description = "Your account does not have access to this page.",
  ...props
}: Partial<StateProps>) {
  return (
    <State
      icon={ShieldAlert}
      title={title}
      description={description}
      {...props}
    />
  )
}
