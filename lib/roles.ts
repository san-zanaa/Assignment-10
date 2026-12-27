export type AppRole = "customer" | "operator" | "admin"

export const ROLE_DASHBOARD: Record<AppRole, string> = {
  customer: "/dashboard",
  operator: "/operator/dashboard",
  admin: "/admin/dashboard",
}

export const ROLE_LABEL: Record<AppRole, string> = {
  customer: "Customer",
  operator: "Operator",
  admin: "Administrator",
}

export function readRole(user: unknown): AppRole | null {
  const role = (user as { role?: unknown } | null | undefined)?.role
  if (typeof role !== "string") return null

  // Better Auth stores roles as strings, and records created by earlier app
  // versions may use the product-facing uppercase spellings. Normalize only
  // the three known platform roles; unknown values still fail closed.
  const normalized = role.trim().toLowerCase()
  return normalized === "customer" ||
    normalized === "operator" ||
    normalized === "admin"
    ? normalized
    : null
}
