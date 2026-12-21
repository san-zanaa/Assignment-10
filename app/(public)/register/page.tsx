import type { Metadata } from "next"
import { AccountAvailability } from "@/components/marketing/account-availability"

export const metadata: Metadata = { title: "Register | Smart Waste" }

export default function RegisterPage() {
  return <AccountAvailability registration />
}
