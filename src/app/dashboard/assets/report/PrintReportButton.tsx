"use client"

import { Printer } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

export function PrintReportButton() {
  const { pick } = useI18n()

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition cursor-pointer print:hidden"
    >
      <Printer className="w-4 h-4" />
      {pick("Print / Save PDF", "Cetak / Simpan PDF")}
    </button>
  )
}
