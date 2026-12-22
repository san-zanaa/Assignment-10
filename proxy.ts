import { NextResponse, type NextRequest } from "next/server"

const SESSION_COOKIE = "better-auth.session_token"
const SECURE_SESSION_COOKIE = "__Secure-better-auth.session_token"

/**
 * Optimistic pre-filter only: visitors without a session cookie are redirected
 * before the page renders. Session validity and the user's role are always
 * verified server-side in `RoleGate` against the database, never from the
 * cookie alone.
 */
export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has(SESSION_COOKIE) ||
    request.cookies.has(SECURE_SESSION_COOKIE)

  if (!hasSession) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/operator/:path*", "/admin/:path*"],
}
