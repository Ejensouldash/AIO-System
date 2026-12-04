"use client"

import { Printer } from "lucide-react"

export function PrintReportButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition cursor-pointer print:hidden"
    >
      <Printer className="w-4 h-4" />
      Print / Save PDF
    </button>
  )
}
