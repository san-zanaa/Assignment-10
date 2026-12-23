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
  return role === "customer" || role === "operator" || role === "admin"
    ? role
    : null
}
