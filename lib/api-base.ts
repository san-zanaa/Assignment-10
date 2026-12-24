export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message)
    this.name = "ApiRequestError"
  }
}

export function apiErrorMessage(
  error: unknown,
  fallback = "The request could not be completed. Please try again."
) {
  return error instanceof ApiRequestError ? error.message : fallback
}

export function apiBaseUrl() {
  const configured = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL
  if (!configured && process.env.NODE_ENV === "production") {
    throw new ApiRequestError(
      "The API address is missing. Configure API_URL or NEXT_PUBLIC_API_URL."
    )
  }
  try {
    const url = new URL(configured || "http://localhost:5000")
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error()
    return url.href.replace(/\/+$/, "")
  } catch {
    throw new ApiRequestError(
      "The API address is invalid. Check API_URL or NEXT_PUBLIC_API_URL."
    )
  }
}
