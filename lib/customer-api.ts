import { headers } from "next/headers"
import { auth } from "@/lib/auth"

export async function customerApi(path: string, init?: RequestInit) {
  const { token } = await auth.api.getToken({ headers: await headers() })
  const apiUrl = (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000"
  ).replace(/\/+$/, "")
  const requestHeaders = new Headers(init?.headers)
  requestHeaders.set("Authorization", `Bearer ${token}`)
  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers: requestHeaders,
    cache: "no-store",
    signal: AbortSignal.timeout(init?.method === "POST" ? 20000 : 12000),
  })
}
