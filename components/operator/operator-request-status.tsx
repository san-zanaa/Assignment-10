import { Badge } from "@/components/ui/badge"
import type { OperatorAssignedRequest } from "@/lib/operator-requests"

export function RequestStatusBadge({
  status,
}: {
  status: OperatorAssignedRequest["status"]
}) {
  const variant =
    status === "COMPLETED" || status === "PAID" || status === "COLLECTED"
      ? "success"
      : status === "REJECTED" || status === "CANCELLED"
        ? "danger"
        : status === "REQUESTED" ||
            status === "APPROVED" ||
            status === "SCHEDULED"
          ? "warning"
          : "neutral"
  return (
    <Badge variant={variant}>
      {status
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/^\w/, (char) => char.toUpperCase())}
    </Badge>
  )
}
