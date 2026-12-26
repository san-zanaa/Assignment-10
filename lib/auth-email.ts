type AuthEmail = {
  to: string
  subject: string
  text: string
}

export function isAuthEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.AUTH_EMAIL_FROM?.trim()
  )
}

export async function sendAuthEmail(email: AuthEmail) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.AUTH_EMAIL_FROM?.trim()
  if (!apiKey || !from) {
    console.warn("Authentication email delivery is not configured.")
    return false
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...email, from }),
      cache: "no-store",
    })
    if (response.ok) return true
    console.error("Authentication email provider rejected a message.", {
      status: response.status,
    })
  } catch (error) {
    console.error("Authentication email provider request failed.", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    })
  }
  return false
}
