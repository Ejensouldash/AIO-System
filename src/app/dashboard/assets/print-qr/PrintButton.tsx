"use client"
import React from "react"
import { useI18n } from "@/components/i18n/I18nProvider"

export default function PrintButton() {
  const { pick } = useI18n()

  return (
    <button 
      onClick={() => {
        if (typeof window !== 'undefined') window.print();
      }}
      className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition"
    >
      {pick("Print Now", "Cetak Sekarang")}
    </button>
  )
}
