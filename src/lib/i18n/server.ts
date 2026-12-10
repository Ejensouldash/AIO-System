import { cache } from "react"
import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  isValidLocale,
  type Locale,
} from "./config"
import { createI18n, type I18nHelpers } from "./translator"

const getGlobalDefaultLocale = cache(async (): Promise<Locale> => {
  try {
    const setting = await prisma.setting.findUnique({
      where: { key: "DEFAULT_LOCALE" },
      select: { value: true },
    })
    if (setting && isValidLocale(setting.value)) {
      return setting.value
    }
  } catch {
    // Fallback safely if DB is unavailable or cold
  }
  return DEFAULT_LOCALE
})

/**
 * Resolves the active locale for the current server request (deduped via React.cache).
 * Priority:
 * 1. Explicit `aio_locale` cookie
 * 2. Authenticated user's persisted `User.preferredLocale` (via cached getAccessInfo)
 * 3. SuperAdmin Global Setting `DEFAULT_LOCALE`
 * 4. System default (`"en"`)
 */
export const getServerLocale = cache(async (): Promise<Locale> => {
  try {
    const cookieStore = await cookies()
    const cookieVal = cookieStore.get(LOCALE_COOKIE_NAME)?.value
    if (isValidLocale(cookieVal)) {
      return cookieVal
    }
  } catch {
    // Ignore when called outside request cookie scope
  }

  try {
    const access = await getAccessInfo()
    if (access && isValidLocale(access.preferredLocale)) {
      return access.preferredLocale
    }
  } catch {
    // Ignore unauthenticated/public context errors
  }

  return getGlobalDefaultLocale()
})

export const getServerI18n = cache(async (): Promise<I18nHelpers> => {
  const locale = await getServerLocale()
  return createI18n(locale)
})
