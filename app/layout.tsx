import localFont from "next/font/local"
import type { Metadata } from "next"
import { headers } from "next/headers"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastProvider } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

const manrope = localFont({
  src: "./fonts/manrope-variable.ttf",
  variable: "--font-manrope",
  weight: "200 800",
  display: "swap",
})

export const metadata: Metadata = {
  title: "EcoCycle | Smart Waste Collection & Recycling",
  description:
    "Request reliable waste collection, track pickups, and support responsible recycling with EcoCycle.",
  ...(process.env.PUBLIC_SITE_URL
    ? {
        metadataBase: new URL(process.env.PUBLIC_SITE_URL),
        openGraph: {
          type: "website",
          siteName: "EcoCycle",
          title: "EcoCycle | Smart Waste Collection & Recycling",
          description:
            "Request reliable waste collection, track pickups, and support responsible recycling with EcoCycle.",
        },
      }
    : {}),
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn("antialiased", manrope.variable, "font-sans")}
    >
      <body>
        <ThemeProvider nonce={nonce}><ToastProvider>{children}</ToastProvider></ThemeProvider>
      </body>
    </html>
  )
}
