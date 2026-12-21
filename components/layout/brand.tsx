import Link from "next/link"
import { Leaf } from "lucide-react"
import { cn } from "@/lib/utils"

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-md font-extrabold tracking-tight",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-forest"
      >
        <Leaf className="size-6" strokeWidth={2.2} />
      </span>
      <span className="text-lg leading-tight">Smart Waste</span>
    </Link>
  )
}
