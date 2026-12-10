"use client"

import { useI18n } from "@/components/i18n/I18nProvider"

export function AssignmentHistory() {
  const { pick } = useI18n()
  return <div>{pick("Assignment History", "Sejarah Penyerahan")}</div>
}