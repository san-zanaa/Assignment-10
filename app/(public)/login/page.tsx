import type { Metadata } from "next"
import { AccountAvailability } from "@/components/marketing/account-availability"

export const metadata: Metadata = { title: "Login | Smart Waste" }

export default function LoginPage() {
  return <AccountAvailability />
}
