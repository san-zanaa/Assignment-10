import { Badge } from "@/components/ui/badge"

export function DemoBadge({ record }: { record: { isDemo?: boolean } }) {
  return record.isDemo ? (
    <Badge variant="neutral" className="ml-2 px-1.5 py-0 text-[10px]">
      DEMO
    </Badge>
  ) : null
}
