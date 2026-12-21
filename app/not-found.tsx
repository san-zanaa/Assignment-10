import Link from "next/link"
import { EmptyState } from "@/components/ui/states"
import { buttonVariants } from "@/components/ui/button"
import { PublicShell } from "@/components/layout/public-shell"

export default function NotFound() {
  return (
    <PublicShell>
      <EmptyState
        title="Page not found"
        description="The page you requested could not be found."
        action={
          <Link href="/" className={buttonVariants()}>
            Back to home
          </Link>
        }
      />
    </PublicShell>
  )
}
