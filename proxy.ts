import { NextResponse, type NextRequest } from "next/server"
import { randomUUID } from "node:crypto"
import { createContentSecurityPolicy } from "./scripts/csp-policy.mjs"

const SESSION_COOKIE = "better-auth.session_token"
const SECURE_SESSION_COOKIE = "__Secure-better-auth.session_token"

/**
 * Optimistic pre-filter only: visitors without a session cookie are redirected
 * before the page renders. Session validity and the user's role are always
 * verified server-side in `RoleGate` against the database, never from the
 * cookie alone.
 */
export function proxy(request: NextRequest) {
  // Keep browser sessions on the origin used by Better Auth and Express.
  const site = process.env.PUBLIC_SITE_URL
  const authOrigin = process.env.BETTER_AUTH_URL
  if (
    process.env.VERCEL_ENV === "production" &&
    request.method === "GET" &&
    request.nextUrl.hostname === "assignment-10-seven-eta.vercel.app" &&
    !request.nextUrl.pathname.startsWith("/api/") &&
    site && authOrigin &&
    new URL(site).origin === new URL(authOrigin).origin &&
    new URL(site).hostname !== request.nextUrl.hostname
  ) {
    const destination = new URL(site)
    destination.pathname = request.nextUrl.pathname
    destination.search = request.nextUrl.search
    return NextResponse.redirect(destination)
  }
  const nonce = Buffer.from(randomUUID()).toString("base64")
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
  const apiOrigin = new URL(apiUrl).origin
  const productionHttps =
    process.env.NODE_ENV === "production" &&
    process.env.BETTER_AUTH_URL?.startsWith("https://") === true
  // React's development stack reconstruction and Webpack source maps require eval.
  const localDevelopment =
    process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(request.nextUrl.hostname)
  const contentSecurityPolicy = createContentSecurityPolicy({ nonce, apiOrigin, productionHttps, localDevelopment })
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy)
  requestHeaders.set("x-nonce", nonce)

  let response: NextResponse
  const hasSession =
    request.cookies.has(SESSION_COOKIE) ||
    request.cookies.has(SECURE_SESSION_COOKIE)
  const pathname = request.nextUrl.pathname
  const isProtectedPath = ["/dashboard", "/operator", "/admin"].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtectedPath && !hasSession) {
    response = NextResponse.redirect(new URL("/login", request.url))
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } })
  }

  response.headers.set("Content-Security-Policy", contentSecurityPolicy)
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
