export const SUPPORTED_LOCALES = ["en", "ms"] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: Locale = "en"

export const LOCALE_COOKIE_NAME = "aio_locale"

export const LOCALE_LABELS: Record<Locale, { short: string; native: string; english: string }> = {
  en: { short: "EN", native: "English", english: "English" },
  ms: { short: "BM", native: "Bahasa Malaysia", english: "Malay" },
}

export function isValidLocale(value: unknown): value is Locale {
  return value === "en" || value === "ms"
}

export function normalizeLocale(value: unknown, fallback: Locale = DEFAULT_LOCALE): Locale {
  if (value === "ms" || value === "bm" || value === "ms-MY") return "ms"
  if (value === "en" || value === "en-MY" || value === "en-GB" || value === "en-US") return "en"
  return fallback
}

export function getIntlLocale(locale: Locale): string {
  return locale === "ms" ? "ms-MY" : "en-MY"
}
