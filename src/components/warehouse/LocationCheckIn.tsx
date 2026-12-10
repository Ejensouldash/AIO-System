"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Loader2, LocateFixed, MapPinOff, Navigation, PackageCheck } from "lucide-react"
import { recordDistributionCheckIn } from "@/app/actions/warehouseTracking"
import { useI18n } from "@/components/i18n/I18nProvider"

type EventType = "DISPATCHED" | "ARRIVED" | "DELIVERED"

const FLOW: Record<EventType, { enLabel: string; msLabel: string; enHelp: string; msHelp: string; icon: typeof Navigation }> = {
  DISPATCHED: {
    enLabel: "Start Journey",
    msLabel: "Mula Perjalanan",
    enHelp: "Record vehicle departure time from warehouse.",
    msHelp: "Rekod masa berlepas kenderaan dari gudang.",
    icon: Navigation,
  },
  ARRIVED: {
    enLabel: "Check-In Arrival",
    msLabel: "Daftar Masuk Ketibaan",
    enHelp: "Record GPS location upon arrival at customer premises.",
    msHelp: "Rekod lokasi GPS apabila tiba di premis pelanggan.",
    icon: LocateFixed,
  },
  DELIVERED: {
    enLabel: "Confirm Delivery",
    msLabel: "Sahkan Penghantaran",
    enHelp: "Complete delivery cycle after goods acknowledgement.",
    msHelp: "Lengkapkan kitaran penghantaran selepas pengesahan penerimaan barangan.",
    icon: PackageCheck,
  },
}

function nextEvent(latest?: string | null): EventType | null {
  if (!latest) return "DISPATCHED"
  if (latest === "DISPATCHED") return "ARRIVED"
  if (latest === "ARRIVED") return "DELIVERED"
  return null
}

export function LocationCheckIn({
  distributionOrderId,
  latestEvent,
}: {
  distributionOrderId: string
  latestEvent?: string | null
}) {
  const router = useRouter()
  const { pick } = useI18n()
  const next = useMemo(() => nextEvent(latestEvent), [latestEvent])
  const [remarks, setRemarks] = useState("")
  const [busy, setBusy] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  if (!next) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
        <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
        <div><p className="font-black">{pick("Delivery Completed", "Penghantaran Selesai")}</p><p className="text-sm text-emerald-700">{pick("No further check-ins required.", "Tiada daftar masuk lanjut diperlukan.")}</p></div>
      </div>
    )
  }

  const config = FLOW[next]
  const label = pick(config.enLabel, config.msLabel)
  const help = pick(config.enHelp, config.msHelp)
  const Icon = config.icon

  const save = async (location: {
    latitude?: number
    longitude?: number
    accuracy?: number
    locationStatus: "CAPTURED" | "DENIED" | "UNAVAILABLE" | "TIMEOUT"
  }) => {
    setBusy(true)
    setMessage(null)
    const result = await recordDistributionCheckIn({
      distributionOrderId,
      eventType: next,
      remarks,
      ...location,
    })
    setBusy(false)
    if (!result.success) {
      setMessage(result.error || pick("Failed to record check-in.", "Gagal merekod daftar masuk."))
      return
    }
    setRemarks("")
    setLocationError(null)
    setMessage(pick("Check-in recorded successfully.", "Daftar masuk berjaya direkodkan."))
    router.refresh()
  }

  const checkInWithLocation = () => {
    setLocationError(null)
    setMessage(null)
    if (!("geolocation" in navigator)) {
      setLocationError(pick("This device does not support geolocation. Please use manual check-in.", "Peranti ini tidak menyokong geolokasi. Sila guna daftar masuk manual."))
      return
    }

    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      position => {
        void save({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          locationStatus: "CAPTURED",
        })
      },
      error => {
        setBusy(false)
        const status = error.code === error.TIMEOUT ? "TIMEOUT" : error.code === error.PERMISSION_DENIED ? "DENIED" : "UNAVAILABLE"
        setLocationError(
          status === "DENIED"
            ? pick("Location access was denied. Please allow location in browser settings or use manual check-in.", "Akses lokasi ditolak. Sila benarkan lokasi dalam tetapan pelayar atau guna daftar masuk manual.")
            : status === "TIMEOUT"
              ? pick("Location request timed out. Please try again or use manual check-in.", "Permintaan lokasi tamat masa. Sila cuba lagi atau guna daftar masuk manual.")
              : pick("Location is unavailable. Try in an open area or use manual check-in.", "Lokasi tidak tersedia. Cuba di kawasan terbuka atau guna daftar masuk manual.")
        )
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="inline-flex rounded-xl bg-sky-100 p-2.5 text-sky-700"><Icon className="h-5 w-5" /></span>
        <div><p className="text-xs font-black uppercase tracking-[0.18em] text-sky-700">{pick("Location Check-In", "Daftar Masuk Lokasi")}</p><h3 className="mt-1 text-lg font-black text-slate-950">{label}</h3><p className="mt-1 text-sm text-slate-500">{help}</p></div>
      </div>

      <label className="mt-5 block text-xs font-black uppercase tracking-wider text-slate-500" htmlFor="tracking-remarks">{pick("Remarks (Optional)", "Catatan (Pilihan)")}</label>
      <textarea id="tracking-remarks" value={remarks} onChange={event => setRemarks(event.target.value)} maxLength={500} rows={2} placeholder={pick("e.g. Goods received and verified by Encik Ahmad", "cth. Barangan diterima dan disahkan oleh Encik Ahmad")} className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100" />

      {locationError && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">{locationError}</div>}
      {message && <div className={`mt-3 rounded-xl p-3 text-sm font-semibold ${message.includes("success") || message.includes("berjaya") ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`} aria-live="polite">{message}</div>}

      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <button onClick={checkInWithLocation} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-black text-white transition hover:bg-sky-700 disabled:cursor-wait disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          {busy ? pick("Acquiring GPS location...", "Mendapatkan lokasi GPS...") : pick(`${label} with GPS Location`, `${label} dengan Lokasi GPS`)}
        </button>
        <button onClick={() => void save({ locationStatus: "UNAVAILABLE" })} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-black text-slate-700 transition hover:border-slate-950 hover:bg-slate-950 hover:text-white disabled:opacity-50">
          <MapPinOff className="h-4 w-4" /> {pick("Manual", "Manual")}
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-slate-400">{pick("Location is requested once for this milestone. Continuous background tracking is not used.", "Lokasi diminta sekali sahaja untuk pencapaian ini. Penjejakan latar belakang berterusan tidak digunakan.")}</p>
    </div>
  )
}
