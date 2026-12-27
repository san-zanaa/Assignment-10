import { randomUUID } from "node:crypto"
import { auth, ensureAuthDatabaseConnection, getAuthDatabaseStatus, getAuthErrorCategory } from "@/lib/auth"
import { authRequestContext } from "@/lib/auth-request-context"
import { toNextJsHandler } from "better-auth/next-js"

export const runtime = "nodejs"

const handlers = toNextJsHandler(auth)

type AuthHandler = (request: Request) => Promise<Response>

async function handleAuthRequest(request: Request, handler: AuthHandler) {
  const requestId = randomUUID()
  const stage = `${request.method} ${new URL(request.url).pathname}`
  const context = { requestId, stage, errorLogged: false }

  return authRequestContext.run(context, async () => {
    try {
      await ensureAuthDatabaseConnection()
      const response = await handler(request)
      if (response.status >= 500 && !context.errorLogged) {
        console.error("Better Auth request failed", {
          requestId,
          stage,
          errorCategory: "auth-handler-server-response",
          httpStatus: response.status,
          databaseStatus: getAuthDatabaseStatus(),
        })
      }
      const headers = new Headers(response.headers)
      headers.set("x-request-id", requestId)
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    } catch (error) {
      const databaseStatus = getAuthDatabaseStatus()
      const httpStatus = databaseStatus === "disconnected" ? 503 : 500
      if (!context.errorLogged) {
        console.error("Better Auth request failed", {
          requestId,
          stage,
          errorCategory: getAuthErrorCategory(error),
          httpStatus,
          databaseStatus,
        })
      }
      return Response.json(
        {
          code: "INTERNAL_SERVER_ERROR",
          message: "Authentication is temporarily unavailable. Please try again.",
        },
        { status: httpStatus, headers: { "x-request-id": requestId } }
      )
    }
  })
}

export function GET(request: Request) {
  return handleAuthRequest(request, handlers.GET)
}

export function POST(request: Request) {
  return handleAuthRequest(request, handlers.POST)
}

export function PATCH(request: Request) {
  return handleAuthRequest(request, handlers.PATCH)
}

export function PUT(request: Request) {
  return handleAuthRequest(request, handlers.PUT)
}

export function DELETE(request: Request) {
  return handleAuthRequest(request, handlers.DELETE)
}

