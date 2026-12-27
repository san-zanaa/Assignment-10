import type { MetadataRoute } from "next"

const publicPaths = [
  "/",
  "/about",
  "/services",
  "/waste-categories",
  "/privacy",
  "/terms",
]

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredUrl = process.env.PUBLIC_SITE_URL
  if (!configuredUrl) return []

  const origin = new URL(configuredUrl).origin
  return publicPaths.map((path) => ({
    url: new URL(path, origin).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
  }))
}
