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

/**
 * Reads a role from backend/session data only. Returns null for missing or
 * unrecognized values so callers never trust a frontend-provided role.
 */
export function normalizeRole(value: unknown): AppRole | null {
  return value === "customer" || value === "operator" || value === "admin"
    ? value
    : null
}

/**
 * Resolves the effective role for an authenticated user. Public sign-up always
 * creates customers, so users without a stored role are treated as customers.
 */
export function effectiveRole(value: unknown): AppRole {
  return normalizeRole(value) ?? "customer"
}

/**
 * Safely reads the role from a backend-returned user object.
 */
export function readRole(user: unknown): AppRole {
  const role = (user as { role?: unknown } | null | undefined)?.role
  return effectiveRole(role)
}
