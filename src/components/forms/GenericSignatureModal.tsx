"use client"

import { useState } from "react"
import { CheckCircle2, X } from "lucide-react"
import { SignaturePadClient } from "@/components/ui/SignaturePadClient"
import { useI18n } from "@/components/i18n/I18nProvider"

export function GenericSignatureModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  userName, 
  role, 
  title,
  description,
  defaultSignatureUrl,
  allowDateEdit = false,
  dateLabel,
  verifierOptions,
  defaultVerifier,
}: { 
  isOpen: boolean
  onClose: () => void
  /**
   * Second argument: the chosen date (YYYY-MM-DD) when `allowDateEdit` is set,
   * otherwise the chosen verifier when `verifierOptions` is given.
   */
  onConfirm: (signature: string, selection?: string) => Promise<void>
  userName: string
  role: string
  title: string
  description?: string
  defaultSignatureUrl?: string | null
  allowDateEdit?: boolean
  dateLabel?: string
  verifierOptions?: readonly string[]
  defaultVerifier?: string
}) {
  const { pick } = useI18n()
  const [signature, setSignature] = useState<string | null>(defaultSignatureUrl || null)
  const [useCustomPad, setUseCustomPad] = useState<boolean>(!defaultSignatureUrl)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date()),
  )
  const [selectedVerifier, setSelectedVerifier] = useState(defaultVerifier || verifierOptions?.[0] || "")
  const hasVerifiers = Boolean(verifierOptions && verifierOptions.length > 0)

  if (!isOpen) return null

  const handleConfirm = async () => {
    if (!signature) return
    if (hasVerifiers && !selectedVerifier) return
    setIsSubmitting(true)
    try {
      await onConfirm(signature, allowDateEdit ? selectedDate : hasVerifiers ? selectedVerifier : undefined)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white border-4 border-black p-6 w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] flex flex-col relative animate-in fade-in zoom-in duration-200">
        <button 
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 text-gray-500 hover:text-black hover:bg-gray-100 p-1 rounded-sm disabled:opacity-50"
        >
          <X className="w-6 h-6" />
        </button>
        
        <h2 className="text-2xl font-black uppercase mb-2 border-b-[3px] border-black pb-2">{title}</h2>
        <p className="text-sm font-bold text-gray-600 mb-6 uppercase tracking-wider">
          {description || pick("By signing below, you verify the accuracy of this document.", "Dengan menandatangani di bawah, anda mengesahkan ketepatan dokumen ini.")}
        </p>

        {allowDateEdit && (
          <div className="mb-5 space-y-1.5">
            <label className="block text-xs font-black uppercase tracking-wider text-gray-600">
              {dateLabel || pick("Approval Date", "Tarikh Kelulusan")}
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-bold text-gray-900 bg-gray-50 outline-none focus:bg-white"
            />
          </div>
        )}

        {hasVerifiers && (
          <div className="mb-5 space-y-1.5">
            <label className="block text-xs font-black uppercase tracking-wider text-gray-600">
              {pick("Verified By", "Disahkan Oleh")} *
            </label>
            <select
              value={selectedVerifier}
              onChange={e => setSelectedVerifier(e.target.value)}
              className="w-full px-4 py-2.5 border-2 border-black rounded-lg text-sm font-black uppercase bg-white outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {verifierOptions!.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}

        {defaultSignatureUrl && !useCustomPad ? (
          <div className="mb-6 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-gray-500">
                {pick("Saved Signature", "Tandatangan Berdaftar")} ({userName} - {role})
              </label>
              <button
                type="button"
                onClick={() => {
                  setUseCustomPad(true)
                  setSignature(null)
                }}
                className="text-xs text-blue-600 font-bold underline hover:text-blue-800"
              >
                {pick("Draw another signature", "Lukis tandatangan lain")}
              </button>
            </div>
            <div className="h-32 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 flex items-center justify-center p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={defaultSignatureUrl} alt="Saved signature" className="max-h-28 max-w-full object-contain" />
            </div>
          </div>
        ) : (
          <div className="mb-6 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-gray-500">
                {pick("Signature", "Tandatangan")} ({role})
              </label>
              {defaultSignatureUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomPad(false)
                    setSignature(defaultSignatureUrl)
                  }}
                  className="text-xs text-blue-600 font-bold underline hover:text-blue-800"
                >
                  {pick("Use saved signature", "Gunakan tandatangan berdaftar")}
                </button>
              )}
            </div>
            <SignaturePadClient 
              onSave={setSignature} 
              label={userName}
            />
          </div>
        )}

        <div className="flex justify-end pt-4 border-t-2 border-gray-100">
          <button
            onClick={handleConfirm}
            disabled={!signature || isSubmitting}
            className="bg-emerald-600 text-white px-6 py-3 font-black uppercase tracking-wider border-2 border-emerald-800 hover:bg-emerald-700 transition-all shadow-[4px_4px_0px_0px_rgba(6,78,59,1)] hover:shadow-none hover:translate-y-[4px] hover:translate-x-[4px] disabled:opacity-50 flex items-center cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 mr-2" />
            {isSubmitting ? pick("Confirming...", "Mengesahkan...") : pick("Confirm & Sign", "Sahkan & Tandatangan")}
          </button>
        </div>
      </div>
    </div>
  )
}
