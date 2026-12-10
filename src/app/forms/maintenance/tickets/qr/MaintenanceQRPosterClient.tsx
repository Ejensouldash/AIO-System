"use client"

import { useState, useEffect } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Printer, ArrowLeft, QrCode, Copy, Check, ExternalLink } from "lucide-react"
import Link from "next/link"
import { DEFAULT_COMPANY_PROFILE } from "@/lib/company-profile"
import { useI18n } from "@/components/i18n/I18nProvider"

const DEFAULT_PORTAL_BASE = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "")

export function MaintenanceQRPosterClient() {
  const { pick } = useI18n()
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState(DEFAULT_PORTAL_BASE)

  useEffect(() => {
    if (!origin && typeof window !== "undefined") {
      setOrigin(window.location.origin)
    }
  }, [origin])

  const qrLink = `${origin || ""}/public/maintenance/request`

  const handlePrint = () => {
    window.print()
  }

  const handleCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(qrLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      {/* Screen Controls (Hidden on Print) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/forms/maintenance/tickets"
              className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-slate-900 mb-2 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> {pick("Back to FMS Work Request", "Kembali ke Permintaan Kerja FMS")}
            </Link>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="h-5 w-5 text-blue-600" />
              {pick("FMS Work Request QR Poster", "Poster QR Permintaan Kerja FMS")}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {pick(
                "Print this official QR poster and display it on factory notice boards, security guard posts, or near machinery. Staff, operators, and contractors can scan to submit breakdown and repair reports instantly without logging in.",
                "Cetak poster QR rasmi ini dan pamerkan di papan notis kilang, pondok pengawal keselamatan, atau berhampiran mesin. Staf, operator, dan kontraktor boleh mengimbas untuk menghantar laporan kerosakan dan pembaikan serta-merta tanpa log masuk."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
              title={pick("Copy Public Link", "Salin Pautan Awam")}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-700">{pick("Copied!", "Disalin!")}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-500" />
                  <span>{pick("Copy Link", "Salin Pautan")}</span>
                </>
              )}
            </button>

            <a
              href={qrLink}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all flex items-center gap-1.5"
              title={pick("Open Public Portal", "Buka Portal Awam")}
            >
              <ExternalLink className="h-4 w-4 text-slate-500" />
              <span>{pick("Open Portal", "Buka Portal")}</span>
            </a>

            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>{pick("Print Poster (A4)", "Cetak Poster (A4)")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Single Universal Printable Poster */}
      <div className="flex justify-center">
        <div className="bg-white rounded-3xl shadow-xl border-4 border-slate-900 p-8 sm:p-10 flex flex-col items-center text-center max-w-lg w-full print:shadow-none print:border-4 print:border-black print:max-w-none print:w-full print:p-6 print:rounded-none">
          {/* Header */}
          <div className="w-full border-b-2 border-slate-900 pb-4 mb-6">
            <div className="flex items-center justify-center gap-2.5 mb-1.5">
              <div className="h-9 w-9 bg-blue-600 text-white rounded-xl flex items-center justify-center font-black text-base shadow-sm">
                A
              </div>
              <span className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                {DEFAULT_COMPANY_PROFILE.brandName}
              </span>
            </div>
            <p className="text-xs font-black tracking-widest uppercase text-blue-700">
              {pick("FMS WORK REQUEST FORMS", "BORANG PERMINTAAN KERJA FMS")}
            </p>
            <div className="mt-2 inline-block bg-slate-900 text-white text-[10px] font-mono px-3.5 py-0.5 rounded-full font-bold">
              AIO SYSTEM • FMS QR01
            </div>
          </div>

          {/* Title & Call to action */}
          <div className="mb-6 space-y-1">
            <h2 className="text-3xl font-black uppercase text-slate-900 tracking-tight">
              {pick("FMS WORK REQUEST", "PERMINTAAN KERJA FMS")}
            </h2>
            <p className="text-xs font-black text-slate-700 uppercase tracking-wide">
              {pick("SCAN TO REPORT BREAKDOWN / REPAIR", "IMBAS UNTUK LAPOR KEROSAKAN / PEMBAIKAN")}
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              {pick("Mechanical • Civil & Facility • Electrical", "Mekanikal • Sivil & Fasiliti • Elektrikal")}
            </p>
          </div>

          {/* QR Code Container */}
          <div className="p-5 bg-white border-2 border-slate-900 rounded-2xl shadow-inner mb-6 flex items-center justify-center">
            <QRCodeSVG
              value={qrLink}
              size={260}
              level="H"
              includeMargin={true}
            />
          </div>

          {/* Location Notice */}
          <div className="w-full bg-slate-50 border-2 border-slate-900 rounded-xl p-3.5 mb-5 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
              {pick("Location / Plant Facilities", "Lokasi / Fasiliti Kilang")}
            </span>
            <span className="text-base font-black text-slate-900 block">
              {pick(`All ${DEFAULT_COMPANY_PROFILE.brandName} Branches & Plants`, `Semua Cawangan & Kilang ${DEFAULT_COMPANY_PROFILE.brandName}`)}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5 font-medium">
              {pick("(Select your plant branch and machinery area in the form upon scanning)", "(Pilih cawangan kilang dan kawasan mesin dalam borang selepas mengimbas)")}
            </span>
          </div>

          {/* Instructions */}
          <div className="w-full text-left bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 text-[11px] text-slate-700 space-y-1.5">
            <p className="font-bold text-blue-900">{pick("Instructions:", "Arahan:")}</p>
            <ol className="list-decimal list-inside space-y-1 text-slate-600 font-medium">
              <li>{pick("Open smartphone camera & scan the QR code above.", "Buka kamera telefon pintar & imbas kod QR di atas.")}</li>
              <li>{pick("Select plant location, describe breakdown, and attach photos.", "Pilih lokasi kilang, terangkan kerosakan, dan lampirkan foto.")}</li>
              <li>{pick("Tap", "Tekan")} <span className="font-bold text-slate-800">{pick("Submit", "Hantar")}</span> — {pick("the maintenance team on duty will be notified immediately.", "pasukan penyelenggaraan bertugas akan dimaklumkan serta-merta.")}</li>
            </ol>
          </div>

          {/* Footer */}
          <div className="w-full mt-6 pt-3 border-t border-slate-200 text-[10px] text-slate-400 font-mono flex items-center justify-between">
            <span>{pick("AIO System Digital Operations", "Operasi Digital Sistem AIO")}</span>
            <span className="font-bold text-slate-500">{pick("No Account Required", "Tiada Akaun Diperlukan")}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
