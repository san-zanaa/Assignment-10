import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-md font-extrabold tracking-tight",
        className
      )}
    >
      <picture className="grid h-12 w-14 shrink-0 place-items-center overflow-hidden">
        <source
          media="(prefers-reduced-motion: reduce)"
          srcSet="/assets/logo-still.png"
        />
        <Image
          src="/assets/logo.gif"
          alt=""
          width={510}
          height={339}
          unoptimized
          loading="eager"
          className="h-12 w-auto max-w-none object-contain"
        />
      </picture>
      <span className="text-xl leading-tight sm:text-2xl">EcoCycle</span>
    </Link>
  )
}
