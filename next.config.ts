import type { NextConfig } from "next"

import { validateDistDir } from "./scripts/dist-dir-validation.mjs"

const isPublicHttpsOrigin = (value: string | undefined) => {
  if (!value) return false
  try {
    const url = new URL(value)
    const hostname = url.hostname.toLowerCase()
    const loopbackHost = hostname === "localhost" || hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1" ||
      hostname === "0.0.0.0"
    return url.protocol === "https:" && !loopbackHost && !url.username && !url.password &&
      url.pathname === "/" && !url.search && !url.hash
  } catch {
    return false
  }
}

if (process.env.NODE_ENV === "production") {
  for (const key of ["PUBLIC_SITE_URL", "BETTER_AUTH_URL", "NEXT_PUBLIC_API_URL", "JWT_ISSUER"]) {
    if (!isPublicHttpsOrigin(process.env[key])) {
      throw new Error(`${key} must be configured as a public HTTPS origin for production.`)
    }
  }
}

const apiUrl = (process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5000")).replace(/\/+$/, "")
const publicUrl = process.env.BETTER_AUTH_URL || process.env.CLIENT_URL || ""
const productionHttps = process.env.NODE_ENV === "production" && isPublicHttpsOrigin(publicUrl)
const nextConfig: NextConfig = {
  distDir: validateDistDir(process.env.NEXT_DIST_DIR || ".next"),
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...(productionHttps ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
      ],
    }]
  },
  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
