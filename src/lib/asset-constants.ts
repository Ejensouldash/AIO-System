import type { Locale } from "@/lib/i18n/config"

export const MAX_BLANK_QR_BATCH_SIZE = 100

const ASSET_CONDITION_LABELS: Record<string, { en: string; ms: string }> = {
  Good: { en: "Good", ms: "Baik" },
  Usable: { en: "Usable", ms: "Boleh Diguna" },
  Bad: { en: "Bad", ms: "Rosak" },
  Unused: { en: "Unused", ms: "Tidak Digunakan" },
  Unregistered: { en: "Unregistered", ms: "Belum Didaftarkan" },
}

export function translateAssetCondition(
  condition: string | null | undefined,
  locale: Locale
): string {
  if (!condition) return "—"
  const entry = ASSET_CONDITION_LABELS[condition]
  if (entry) return entry[locale]
  return condition
}
