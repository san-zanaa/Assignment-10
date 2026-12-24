const internalOrigin = "https://ecocycle.invalid"

export function safePostAuthPath(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  )
    return null

  try {
    const url = new URL(value, internalOrigin)
    if (url.origin !== internalOrigin || ["/login", "/register"].includes(url.pathname))
      return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}
