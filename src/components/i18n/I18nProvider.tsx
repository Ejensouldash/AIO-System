"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react"
import { useRouter } from "next/navigation"
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config"
import { createI18n, type I18nHelpers } from "@/lib/i18n/translator"
import { setLocalePreference } from "@/app/actions/locale"

export interface I18nContextValue extends I18nHelpers {
  setLocale: (next: Locale) => void
  isSwitching: boolean
}

const I18nContext = createContext<I18nContextValue | null>(null)

function writeClientCookie(locale: Locale) {
  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`
  } catch {
    // Ignore cookie errors in restricted environments
  }
}

export function I18nProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale: Locale
  children: React.ReactNode
}) {
  const router = useRouter()
  const [locale, setLocaleState] = useState<Locale>(
    isValidLocale(initialLocale) ? initialLocale : DEFAULT_LOCALE
  )
  const [isPending, startTransition] = useTransition()

  // Keep client state synced if server initialLocale updates (e.g. after login redirect)
  useEffect(() => {
    if (isValidLocale(initialLocale) && initialLocale !== locale) {
      setLocaleState(initialLocale)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLocale])

  // Keep <html lang> and cookie synced on mount/change
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale
      writeClientCookie(locale)
    }
  }, [locale])

  const setLocale = useCallback(
    (next: Locale) => {
      if (!isValidLocale(next) || next === locale) return

      // 1. Optimistic immediate client update (0ms for Client Components)
      setLocaleState(next)
      if (typeof document !== "undefined") {
        document.documentElement.lang = next
        writeClientCookie(next)
      }

      // 2. Persist to server cookie + User DB preference, then refresh RSC tree
      startTransition(async () => {
        await setLocalePreference(next)
        router.refresh()
      })
    },
    [locale, router]
  )

  const value = useMemo<I18nContextValue>(() => {
    const helpers = createI18n(locale)
    return {
      ...helpers,
      setLocale,
      isSwitching: isPending,
    }
  }, [locale, setLocale, isPending])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    // Graceful fallback if rendered outside provider (e.g. isolated preview/tests)
    const helpers = createI18n(DEFAULT_LOCALE)
    return {
      ...helpers,
      setLocale: () => {},
      isSwitching: false,
    }
  }
  return ctx
}
