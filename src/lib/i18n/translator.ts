import type { Locale } from "./config"
import { DICTIONARIES, type TranslationKey } from "./dictionaries"
import { translateStatus } from "./enums"
import {
  formatMalaysiaDate,
  formatMalaysiaDateTime,
  formatMalaysiaTime,
} from "@/lib/dateTime"

export type TranslationParams = Record<string, string | number>

export interface I18nHelpers {
  locale: Locale
  t: (key: TranslationKey, params?: TranslationParams) => string
  pick: (en: string, ms: string) => string
  tStatus: (status: string | null | undefined) => string
  formatDate: (date: Date | string | number | null | undefined, style?: "short" | "medium") => string
  formatDateTime: (date: Date | string | number | null | undefined, includeSeconds?: boolean) => string
  formatTime: (date: Date | string | number | null | undefined, includeSeconds?: boolean) => string
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, token) => {
    const value = params[token]
    return value !== undefined && value !== null ? String(value) : match
  })
}

export function translateKey(
  locale: Locale,
  key: TranslationKey,
  params?: TranslationParams
): string {
  const dotIdx = key.indexOf(".")
  if (dotIdx === -1) return key
  const ns = key.slice(0, dotIdx) as keyof (typeof DICTIONARIES)["en"]
  const field = key.slice(dotIdx + 1)

  const activeDict = DICTIONARIES[locale]?.[ns] as Record<string, string> | undefined
  const fallbackDict = DICTIONARIES.en[ns] as Record<string, string> | undefined
  const raw = activeDict?.[field] ?? fallbackDict?.[field] ?? key

  return interpolate(raw, params)
}

export function createI18n(locale: Locale): I18nHelpers {
  return {
    locale,
    t: (key, params) => translateKey(locale, key, params),
    pick: (en, ms) => (locale === "ms" ? ms : en),
    tStatus: (status) => translateStatus(status, locale),
    formatDate: (date, style = "short") => formatMalaysiaDate(date, style, locale),
    formatDateTime: (date, includeSeconds = true) => formatMalaysiaDateTime(date, includeSeconds, locale),
    formatTime: (date, includeSeconds = true) => formatMalaysiaTime(date, includeSeconds, locale),
  }
}
