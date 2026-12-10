"use server"

import { cookies } from "next/headers"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import {
  LOCALE_COOKIE_NAME,
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config"

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year

/**
 * Persists the user's selected locale to the HTTP cookie and (if logged in) to User.preferredLocale in Postgres.
 */
export async function setLocalePreference(locale: Locale): Promise<{ success: boolean; locale?: Locale; error?: string }> {
  if (!isValidLocale(locale)) {
    return { success: false, error: "Invalid language selection." }
  }

  try {
    const cookieStore = await cookies()
    cookieStore.set(LOCALE_COOKIE_NAME, locale, {
      path: "/",
      maxAge: COOKIE_MAX_AGE,
      sameSite: "lax",
      httpOnly: false,
    })

    const session = await auth()
    if (session?.user?.id) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { preferredLocale: locale },
      }).catch(() => {
        // Non-fatal if DB write transiently fails; cookie already updated
      })
    }

    return { success: true, locale }
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update language preference." }
  }
}
