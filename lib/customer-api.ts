import { headers } from "next/headers"
import { auth } from "@/lib/auth"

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

function apiBaseUrl() {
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

export async function customerApi(path: string, init?: RequestInit) {
  const apiUrl = apiBaseUrl()
  let token: string
  try {
    const result = await auth.api.getToken({ headers: await headers() })
    if (!result?.token)
      throw new ApiRequestError(
        "Your session has expired. Please sign in again.",
        401
      )
    token = result.token
  } catch (error) {
    if (error instanceof ApiRequestError) throw error
    const status =
      typeof error === "object" && error !== null && "statusCode" in error
        ? error.statusCode
        : undefined
    if (status === 401 || status === 403)
      throw new ApiRequestError(
        "Your session is no longer authorized. Please sign in again.",
        status
      )
    throw new ApiRequestError(
      "The authentication service could not issue an API token. Please try again."
    )
  }
  const requestHeaders = new Headers(init?.headers)
  requestHeaders.set("Authorization", `Bearer ${token}`)
  try {
    return await fetch(`${apiUrl}${path}`, {
      ...init,
      headers: requestHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    })
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new ApiRequestError(
        "The backend API did not respond in time. Please retry."
      )
    }
    throw new ApiRequestError(
      "Cannot connect to the backend API. Check that Express is running and its configured API address is reachable."
    )
  }
}

type ApiEnvelope<T> = { success: boolean; data?: T; message?: string }

async function readEnvelope<T>(
  response: Response
): Promise<ApiEnvelope<T> | null> {
  try {
    const result: unknown = await response.json()
    if (
      typeof result === "object" &&
      result !== null &&
      "success" in result &&
      typeof result.success === "boolean"
    ) {
      return result as ApiEnvelope<T>
    }
  } catch {
    // A proxy or missing route can return HTML rather than the API envelope.
  }
  return null
}

function responseError(
  response: Response,
  result: ApiEnvelope<unknown> | null
) {
  const status = response.status
  const message =
    typeof result?.message === "string" && result.message.length <= 300
      ? result.message
      : undefined
  if (status === 401)
    return new ApiRequestError(
      "Your API session has expired or could not be verified. Please sign in again.",
      status
    )
  if (status === 403)
    return new ApiRequestError(
      "Your account is not authorized for this operation.",
      status
    )
  if (status === 404)
    return new ApiRequestError(
      message && message !== "Route not found"
        ? message
        : "The backend API endpoint was not found. Check the API address and backend version.",
      status
    )
  if (status === 400 || status === 409)
    return new ApiRequestError(
      message ||
        "The backend rejected the supplied data. Check the fields and try again.",
      status
    )
  if (status === 429)
    return new ApiRequestError(
      "Too many API requests. Wait a moment and retry.",
      status
    )
  if (status === 405)
    return new ApiRequestError(
      "The backend does not support this request method. Check the backend version.",
      status
    )
  if (status === 503) {
    if (message === "Authentication key service unavailable")
      return new ApiRequestError(
        "The authentication key service is unreachable. Please retry.",
        status
      )
    if (message === "Database unavailable")
      return new ApiRequestError(
        "The backend database is not ready. Wait for MongoDB to reconnect and retry.",
        status
      )
    return new ApiRequestError(
      "The backend returned HTTP 503. Check the service readiness and retry.",
      status
    )
  }
  if (status >= 500)
    return new ApiRequestError(
      "The backend could not complete the request (HTTP " +
        status +
        "). Please retry.",
      status
    )
  return new ApiRequestError(
    "The backend returned an unexpected response. Check the API address and response format.",
    status
  )
}

export async function assertApiSuccess(response: Response) {
  const result = await readEnvelope<unknown>(response)
  if (!response.ok || !result?.success) throw responseError(response, result)
}

export async function readApiData<T>(response: Response): Promise<T> {
  const result = await readEnvelope<T>(response)
  if (!response.ok || !result?.success || result.data == null)
    throw responseError(response, result)
  return result.data
}

export async function readApiDetail<T>(
  response: Response,
  notFoundMessage: string
): Promise<T | null> {
  const result = await readEnvelope<T>(response)
  if (response.status === 404 && result?.message === notFoundMessage)
    return null
  if (!response.ok || !result?.success || result.data == null)
    throw responseError(response, result)
  return result.data
}
