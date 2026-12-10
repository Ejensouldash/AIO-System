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
