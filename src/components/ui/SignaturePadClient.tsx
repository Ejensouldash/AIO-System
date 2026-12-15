"use client"

import { useRef, useState, useEffect } from "react"
import SignatureCanvas from "react-signature-canvas"
import { Eraser, PenTool, CheckCircle2, RefreshCw } from "lucide-react"
import { getCurrentUserSignature } from "@/app/actions/user"
import { useI18n } from "@/components/i18n/I18nProvider"
import { isSelectedStaffCurrentUser } from "@/lib/gmpStaff"

interface SignaturePadClientProps {
  onSave: (signatureValue: string | null) => void
  label?: string
  savedSignatureUrl?: string | null
  autoLoadSaved?: boolean
  /**
   * Name of a staff <select>/<input> in the same form. When set, the profile
   * signature is only offered while that field matches the signed-in user.
   */
  watchFieldName?: string
  currentUserName?: string | null
  /** Increment to clear the pad from the parent. */
  clearSignal?: number
}

export function SignaturePadClient({
  onSave,
  label,
  savedSignatureUrl,
  autoLoadSaved = true,
  watchFieldName,
  currentUserName,
  clearSignal,
}: SignaturePadClientProps) {
  const { pick } = useI18n()
  const resolvedLabel = label || pick("Signature", "Tandatangan")
  const sigCanvas = useRef<SignatureCanvas>(null)
  const [isEmpty, setIsEmpty] = useState(true)
  const [savedUrl, setSavedUrl] = useState<string | null>(savedSignatureUrl || null)
  const [isUsingSaved, setIsUsingSaved] = useState(false)
  const [isLoadingProfile, setIsLoadingProfile] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const [watchedValue, setWatchedValue] = useState("")

  // Follow the selected staff member so a colleague's profile signature is never used.
  useEffect(() => {
    if (!watchFieldName) return
    const form = rootRef.current?.closest("form")
    if (!form) return
    const read = () => {
      const el = form.elements.namedItem(watchFieldName) as HTMLInputElement | HTMLSelectElement | null
      setWatchedValue(el?.value || "")
    }
    read()
    form.addEventListener("change", read)
    form.addEventListener("input", read)
    return () => {
      form.removeEventListener("change", read)
      form.removeEventListener("input", read)
    }
  }, [watchFieldName])

  const staffMatches = !watchFieldName || isSelectedStaffCurrentUser(watchedValue, currentUserName)
  const effectiveAutoLoad = autoLoadSaved && staffMatches

  // Fetch current user's profile signature on mount if autoLoadSaved is enabled
  useEffect(() => {
    let isMounted = true

    async function loadSignature() {
      if (!effectiveAutoLoad && watchFieldName) {
        setIsUsingSaved(prev => {
          if (prev) onSave(null)
          return false
        })
        return
      }

      if (savedSignatureUrl) {
        setSavedUrl(savedSignatureUrl)
        if (effectiveAutoLoad) {
          setIsUsingSaved(true)
          onSave(savedSignatureUrl)
        }
        return
      }

      if (effectiveAutoLoad) {
        try {
          setIsLoadingProfile(true)
          const res = await getCurrentUserSignature()
          if (isMounted && res.success && res.data?.signatureUrl) {
            setSavedUrl(res.data.signatureUrl)
            setIsUsingSaved(true)
            onSave(res.data.signatureUrl)
          }
        } catch (err) {
          console.error("Failed to load user profile signature:", err)
        } finally {
          if (isMounted) setIsLoadingProfile(false)
        }
      }
    }

    loadSignature()

    return () => {
      isMounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSignatureUrl, effectiveAutoLoad])

  useEffect(() => {
    if (clearSignal === undefined) return
    sigCanvas.current?.clear()
    setIsEmpty(true)
    setIsUsingSaved(false)
    onSave(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearSignal])

  const handleUseSaved = () => {
    if (savedUrl) {
      setIsUsingSaved(true)
      onSave(savedUrl)
    }
  }

  const handleSwitchToManual = () => {
    setIsUsingSaved(false)
    sigCanvas.current?.clear()
    setIsEmpty(true)
    onSave(null)
  }

  const clear = () => {
    sigCanvas.current?.clear()
    setIsEmpty(true)
    onSave(null)
  }

  const handleEnd = () => {
    if (sigCanvas.current?.isEmpty()) {
      setIsEmpty(true)
      onSave(null)
    } else {
      setIsEmpty(false)
      // Save as transparent PNG
      onSave(sigCanvas.current?.getTrimmedCanvas().toDataURL("image/png") || null)
    }
  }

  return (
    <div ref={rootRef} className="flex flex-col items-center w-full">
      <div className="w-full flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <label className="text-xs font-black uppercase tracking-wider text-gray-700">
            {resolvedLabel}
          </label>
          {isUsingSaved && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-200">
              <CheckCircle2 className="w-3 h-3 mr-1 text-green-600" /> {pick("Profile", "Profil")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {savedUrl && isUsingSaved && (
            <button
              type="button"
              onClick={handleSwitchToManual}
              className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer"
            >
              <PenTool className="w-3 h-3" /> {pick("Draw Manually", "Lukis Manual")}
            </button>
          )}

          {savedUrl && !isUsingSaved && staffMatches && (
            <button
              type="button"
              onClick={handleUseSaved}
              className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer mr-2"
            >
              <CheckCircle2 className="w-3 h-3" /> {pick("Use Profile Signature", "Guna Tandatangan Profil")}
            </button>
          )}

          {!isUsingSaved && (
            <button
              type="button"
              onClick={clear}
              className="text-xs text-red-500 hover:text-red-700 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Eraser className="w-3 h-3" /> {pick("Clear", "Padam")}
            </button>
          )}
        </div>
      </div>

      {isUsingSaved && savedUrl ? (
        <div className="w-full border-[3px] border-black bg-white rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-4 flex flex-col items-center justify-center min-h-[8rem] md:min-h-[10rem] transition-all relative">
          <img
            src={savedUrl}
            alt={pick("Profile Signature", "Tandatangan Profil")}
            className="max-h-24 md:max-h-28 max-w-full object-contain pointer-events-none"
          />
          <div className="absolute bottom-2 right-2 text-[10px] text-gray-400 font-medium tracking-tight">
            {pick("Verified Profile Signature", "Tandatangan Profil Disahkan")}
          </div>
        </div>
      ) : (
        <div className="w-full border-[3px] border-black bg-white rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-all cursor-crosshair relative">
          {isEmpty && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <span className="text-gray-300 font-black text-xl tracking-widest opacity-50 uppercase text-center px-4">
                {pick("Sign Here", "Tandatangan Di Sini")}
              </span>
            </div>
          )}
          <SignatureCanvas
            ref={sigCanvas}
            onEnd={handleEnd}
            penColor="black"
            backgroundColor="rgba(0,0,0,0)"
            canvasProps={{ className: "w-full h-32 md:h-40" }}
          />
        </div>
      )}
    </div>
  )
}
