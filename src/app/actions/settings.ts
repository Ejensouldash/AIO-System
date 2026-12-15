"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import { getServerI18n } from "@/lib/i18n/server"
import { isValidLocale } from "@/lib/i18n/config"

/**
 * Update user self-service profile (name & password change).
 */
export async function updateProfile(formData: FormData) {
  const { t } = await getServerI18n()
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: t("errors.unauthorized") }

  const name = (formData.get("name") as string || "").trim()
  const password = formData.get("password") as string || ""
  const confirmPassword = formData.get("confirmPassword") as string || ""

  if (!name) {
    return { success: false, error: t("errors.fullNameRequired") }
  }

  try {
    const updateData: { name: string; password?: string } = { name }

    if (password.trim()) {
      if (password.length < 6) {
        return { success: false, error: t("auth.passwordMinLength") }
      }
      if (password !== confirmPassword) {
        return { success: false, error: t("auth.passwordMismatch") }
      }
      updateData.password = await bcrypt.hash(password, 10)
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: updateData
    })

    revalidatePath("/settings")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || t("errors.failedToUpdateProfile") }
  }
}

/**
 * Superadmin global system settings updates (Company Profile, Name & Default Locale).
 */
export async function updateGlobalSettings(formData: FormData) {
  const { t } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: t("errors.unauthorized") }

  const companyName = formData.get("COMPANY_NAME") as string
  const supportEmail = formData.get("SUPPORT_EMAIL") as string
  const defaultLocaleRaw = formData.get("DEFAULT_LOCALE") as string | null
  const defaultLocale = isValidLocale(defaultLocaleRaw) ? defaultLocaleRaw : "en"

  try {
    const upsertSetting = async (key: string, value: string | null) => {
      const val = value !== null && value !== undefined ? value.trim() : ""
      await prisma.setting.upsert({
        where: { key },
        update: { value: val },
        create: { key, value: val }
      })
    }

    const tasks = [
      upsertSetting("COMPANY_NAME", companyName),
      upsertSetting("SUPPORT_EMAIL", supportEmail),
      upsertSetting("DEFAULT_LOCALE", defaultLocale),
    ]

    await Promise.all(tasks)

    revalidatePath("/settings")
    revalidatePath("/")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Superadmin: email delivery (Resend) + Sales Order finance notification recipients.
 * The API key is write-only: it is never sent back to the browser.
 */
export async function updateEmailSettings(formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const financeEmailsRaw = String(formData.get("SO_FINANCE_EMAILS") || "")
  const fromEmail = String(formData.get("RESEND_FROM_EMAIL") || "").trim()
  const apiKey = String(formData.get("RESEND_API_KEY") || "").trim()
  const clearKey = formData.get("CLEAR_RESEND_API_KEY") === "on"

  const emails = financeEmailsRaw.split(/[\s,;]+/).map(e => e.trim().toLowerCase()).filter(Boolean)
  const invalid = emails.filter(e => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
  if (invalid.length) return { success: false, error: pick(`Invalid email: ${invalid.join(", ")}`, `E-mel tidak sah: ${invalid.join(", ")}`) }
  if (fromEmail && !/@/.test(fromEmail)) return { success: false, error: pick("Sender must contain an email address, e.g. AIO System <noreply@yourdomain.com>.", "Pengirim mesti mengandungi alamat e-mel, cth. AIO System <noreply@domainanda.com>.") }
  if (apiKey && !apiKey.startsWith("re_")) return { success: false, error: pick("Resend API keys start with \"re_\".", "Kunci API Resend bermula dengan \"re_\".") }

  const upsert = (key: string, value: string) =>
    prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })

  try {
    await upsert("SO_FINANCE_EMAILS", [...new Set(emails)].join(", "))
    await upsert("RESEND_FROM_EMAIL", fromEmail)
    if (clearKey) await prisma.setting.deleteMany({ where: { key: "RESEND_API_KEY" } })
    else if (apiKey) await upsert("RESEND_API_KEY", apiKey)
    revalidatePath("/settings")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/** Superadmin: send a test email to their own address to confirm Resend works. */
export async function sendTestEmail() {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN" || !session.user.email) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }
  const { sendEmailNotification } = await import("@/lib/email")
  const result = await sendEmailNotification({
    to: session.user.email,
    subject: "AIO System – test email",
    html: `<div style="font-family: Arial, sans-serif; padding: 20px;"><h2 style="color:#0e7490;">Email delivery works ✔</h2><p>This test was sent from AIO System Settings.</p></div>`,
  })
  if (!result.success) return { success: false, error: String(result.error) }
  if ((result as { mocked?: boolean }).mocked) return { success: false, error: pick("No Resend API key is configured yet.", "Kunci API Resend belum dikonfigurasi.") }
  return { success: true, to: session.user.email }
}
