import { sendEmailNotification } from "@/lib/email"

/**
 * GMP email adapter. Delivery goes through the shared Resend integration in
 * `@/lib/email` (configured in Settings → Email & Notifications).
 */
export interface EmailOptions {
  to: string[]
  subject: string
  html: string
  icsContent?: string
}

export interface SendEmailResult {
  success: boolean
  error?: string
  mocked?: boolean
}

export async function sendEmailWithDetails({ to, subject, html, icsContent }: EmailOptions): Promise<SendEmailResult> {
  const recipients = to.map(e => e.trim()).filter(Boolean)
  if (recipients.length === 0) return { success: false, error: "No recipients." }
  const res = await sendEmailNotification({
    to: recipients,
    subject,
    html,
    attachments: icsContent
      ? [{ filename: "invite.ics", content: Buffer.from(icsContent, "utf8").toString("base64"), contentType: "text/calendar; method=REQUEST" }]
      : undefined,
  })
  return {
    success: res.success,
    error: res.success ? undefined : typeof res.error === "string" ? res.error : "Email delivery failed.",
    mocked: "mocked" in res ? Boolean(res.mocked) : undefined,
  }
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const res = await sendEmailWithDetails(options)
  return res.success
}
