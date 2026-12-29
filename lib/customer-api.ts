import { headers } from "next/headers"
import { getAuth } from "@/lib/auth"
import { ApiRequestError, apiBaseUrl } from "@/lib/api-base"
import { isAdminDemo } from "@/lib/admin-data"
import { parseMongoDatabaseName } from "@/scripts/mongo-uri-validation.mjs"

export { ApiRequestError, apiErrorMessage } from "@/lib/api-base"

function backendApiUrl() {
  const url = new URL(apiBaseUrl())
  const mongoUri = process.env.MONGODB_URI?.trim() || process.env.MONGODB_URL?.trim()
  if (
    process.env.NODE_ENV === "development" &&
    parseMongoDatabaseName(mongoUri) === "test" &&
    url.hostname === "localhost" &&
    url.port === "5000"
  ) {
    // The test backend binds to IPv4 loopback. Pin server-side calls to that
    // listener so `localhost` cannot select a different wildcard listener.
    url.hostname = "127.0.0.1"
  }
  return url.href.replace(/\/+$/, "")
}

export async function customerApi(path: string, init?: RequestInit) {
  const apiUrl = backendApiUrl()
  let token: string
  try {
    const result = await getAuth().api.getToken({ headers: await headers() })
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
  if (path.startsWith("/api/admin/") && (await isAdminDemo())) {
    requestHeaders.set("x-ecocycle-data", "demo")
  }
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
      message && message !== "Internal server error"
        ? message
        : "The backend could not complete the request (HTTP " + status + "). Please retry.",
      status
    )
  if (message && result?.success === false)
    return new ApiRequestError(message, status)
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
