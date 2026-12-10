"use client"

import { useI18n } from "@/components/i18n/I18nProvider"

export function MaintenanceLogs() {
  const { pick } = useI18n()
  return <div>{pick("Maintenance Logs", "Log Penyelenggaraan")}</div>
}