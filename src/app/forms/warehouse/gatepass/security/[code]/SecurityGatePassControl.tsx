"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Layers,
  LogIn,
  LogOut,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User,
  XCircle,
} from "lucide-react"
import { transitionWarehouseGatePassAction } from "@/app/actions/warehouse-gatepass"
import { TactileButton } from "@/components/ui/TactileButton"
import { useI18n } from "@/components/i18n/I18nProvider"

type Data = {
  id: string
  gatePassNo: string
  status: string
  requestedPickupAt: string
  pickupLocation: string
  destination: string
  customerName: string
  transportCompany: string | null
  driverName: string | null
  driverPhone: string | null
  vehicleNo: string | null
  vehicleType: string | null
  checkedInVehicleNo: string | null
  checkedInDriverName: string | null
  checkedInAt: string | null
  loadingCompletedAt: string | null
  checkedOutAt: string | null
  plannedPalletQty: number
  actualPalletQty: number | null
  items: Array<{ id: string; description: string; sku: string | null; uom: string; plannedQty: number; actualQty: number | null }>
  deliveryOrders: Array<{ id: string; doNumber: string }>
}

export function SecurityGatePassControl({ gatePass }: { gatePass: Data }) {
  const router = useRouter()
  const { pick, tStatus, formatDateTime } = useI18n()
  const [pending, startTransition] = useTransition()
  const [vehicleNo, setVehicleNo] = useState(gatePass.checkedInVehicleNo || gatePass.vehicleNo || "")
  const [driverName, setDriverName] = useState(gatePass.checkedInDriverName || gatePass.driverName || "")
  const [remarks, setRemarks] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  function transition(toStatus: "CHECKED_IN" | "CHECKED_OUT" | "REJECTED") {
    setError("")
    setMessage("")
    startTransition(async () => {
      const result = await transitionWarehouseGatePassAction({
        gatePassId: gatePass.id,
        toStatus,
        actor: "SECURITY",
        remarks,
        observedVehicleNo: vehicleNo,
        observedDriverName: driverName,
      })
      if (!result.success) return setError(result.error)
      setMessage(
        toStatus === "CHECKED_IN"
          ? pick("Vehicle Check-In recorded successfully.", "Daftar Masuk kenderaan berjaya direkodkan.")
          : toStatus === "CHECKED_OUT"
          ? pick("Vehicle Check-Out recorded successfully.", "Daftar Keluar kenderaan berjaya direkodkan.")
          : pick("Gatepass entry rejection recorded successfully.", "Penolakan kemasukan Gatepass berjaya direkodkan.")
      )
      router.refresh()
    })
  }

  const canReject = [
    "CUSTOMER_SUBMITTED",
    "WAREHOUSE_ACKNOWLEDGED",
    "PREPARING",
    "READY_FOR_PICKUP",
    "CHECKED_IN",
  ].includes(gatePass.status)

  // Mismatch detection between registered & observed
  const registeredVehicle = (gatePass.vehicleNo || "").trim().toUpperCase()
  const observedVehicle = vehicleNo.trim().toUpperCase()
  const hasVehicleMismatch = registeredVehicle !== "" && observedVehicle !== "" && registeredVehicle !== observedVehicle

  const registeredDriver = (gatePass.driverName || "").trim().toLowerCase()
  const observedDriver = driverName.trim().toLowerCase()
  const hasDriverMismatch = registeredDriver !== "" && observedDriver !== "" && registeredDriver !== observedDriver

  const totalBoxesPlanned = gatePass.items.reduce((sum, item) => sum + item.plannedQty, 0)
  const totalBoxesActual = gatePass.items.reduce((sum, item) => sum + (item.actualQty || 0), 0)
  const palletCount = gatePass.actualPalletQty ?? gatePass.plannedPalletQty

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/forms/warehouse/gatepass/security"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-amber-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> {pick("Scan Another Code", "Imbas Kod Lain")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-black text-slate-950">{gatePass.gatePassNo}</h1>
            <span className="rounded-full bg-amber-100 border border-amber-300 px-3.5 py-1 text-xs font-black text-amber-950 uppercase tracking-wider">
              {tStatus(gatePass.status)}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Alerts */}
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700 shadow-sm animate-in fade-in">
          <XCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-black text-red-800">{pick("Action Blocked:", "Tindakan Disekat:")}</div>
            <div className="mt-1 font-medium">{error}</div>

            {/* Smart Pallet / DO guidance if error mentions pallet or DO */}
            {(error.toLowerCase().includes("pallet") || error.toLowerCase().includes("palet")) && (
              <div className="mt-3">
                <Link
                  href={`/forms/maintenance/pallet-transfer/new?gatepassId=${gatePass.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-black text-white hover:bg-amber-800"
                >
                  <Layers className="h-4 w-4" /> {pick("Open Pallet Ledger Record", "Buka Rekod Lejar Palet")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {message && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800 shadow-sm animate-in fade-in">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" />
          <div className="flex-1">{message}</div>
        </div>
      )}

      {/* Mismatch Warning Alert Banner */}
      {(hasVehicleMismatch || hasDriverMismatch) && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-amber-900">
              {pick("Warning: Physical Discrepancy Detected", "Amaran: Perbezaan Fizikal Dikesan")}
            </div>
            <div className="text-xs text-amber-800 mt-0.5">
              {hasVehicleMismatch && (
                <div>
                  • {pick("Registered license plate", "No. plat didaftarkan")} (<strong>{gatePass.vehicleNo}</strong>) {pick("differs from physical gate observation", "berbeza daripada pemerhatian fizikal di pintu")} (<strong>{vehicleNo}</strong>).
                </div>
              )}
              {hasDriverMismatch && (
                <div>
                  • {pick("Registered driver name", "Nama pemandu didaftarkan")} (<strong>{gatePass.driverName}</strong>) {pick("differs from attending driver", "berbeza daripada pemandu yang hadir")} (<strong>{driverName}</strong>).
                </div>
              )}
              {pick("Please ensure the discrepancy reason is stated in the remarks field below before proceeding.", "Sila pastikan sebab perbezaan dinyatakan dalam ruangan catatan di bawah sebelum meneruskan.")}
            </div>
          </div>
        </div>
      )}

      {/* Split Verification Layout: Registered vs Physical Observation */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left Column: Registered Data */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <Truck className="h-5 w-5 text-cyan-700" /> {pick("Driver & Truck Registration Data", "Data Pendaftaran Pemandu & Lori")}
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Info label={pick("Pickup Time", "Masa Pengambilan")} value={formatDateTime(gatePass.requestedPickupAt, false)} />
              <Info label={pick("Customer", "Pelanggan")} value={gatePass.customerName} />
              <Info label={pick("Registered Plate No.", "No. Plat Didaftarkan")} value={gatePass.vehicleNo || pick("Not provided", "Tidak dinyatakan")} isHighlight={hasVehicleMismatch} />
              <Info label={pick("Vehicle Type", "Jenis Kenderaan")} value={gatePass.vehicleType || "—"} />
              <Info label={pick("Registered Driver Name", "Nama Pemandu Didaftarkan")} value={gatePass.driverName || pick("Not provided", "Tidak dinyatakan")} isHighlight={hasDriverMismatch} />
              <Info label={pick("Phone No.", "No. Telefon")} value={gatePass.driverPhone || "—"} />
              <Info label={pick("Destination", "Destinasi")} value={gatePass.destination} />
              <Info label={pick("Linked DO", "DO Dipautkan")} value={gatePass.deliveryOrders.map((order) => order.doNumber).join(", ") || pick("Not linked", "Tidak dipautkan")} />
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600 bg-slate-50 p-3 rounded-xl">
            <div className="flex items-center justify-between">
              <span>{pick("Planned Load:", "Muatan Dirancang:")}</span>
              <span className="font-bold text-slate-900">{totalBoxesPlanned} {pick("units/boxes", "unit/kotak")} · {gatePass.plannedPalletQty} {pick("pallets", "palet")}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span>{pick("Actual Load (Warehouse):", "Muatan Sebenar (Gudang):")}</span>
              <span className="font-bold text-cyan-800">
                {gatePass.loadingCompletedAt ? `${totalBoxesActual} ${pick("units/boxes", "unit/kotak")} · ${gatePass.actualPalletQty ?? "—"} ${pick("pallets", "palet")}` : pick("Not confirmed yet", "Belum disahkan")}
              </span>
            </div>
          </div>
        </section>

        {/* Right Column: Physical Gate Observation & Action */}
        <section className="rounded-3xl border-2 border-amber-300 bg-amber-50/50 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-amber-950">
              <ShieldAlert className="h-5 w-5 text-amber-700" /> {pick("Security Guard Physical Observation", "Pemerhatian Fizikal Pengawal Keselamatan")}
            </h2>

            <div className="mt-5 space-y-4">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                {pick("Actual Vehicle Plate No. (Physical)", "No. Plat Kenderaan Sebenar (Fizikal)")}
                <input
                  value={vehicleNo}
                  onChange={(event) => setVehicleNo(event.target.value.toUpperCase())}
                  className={`mt-1.5 w-full rounded-2xl border px-3.5 py-3 text-base font-black uppercase font-mono tracking-wider outline-none transition-all ${
                    hasVehicleMismatch ? "border-amber-500 bg-amber-100/50 text-amber-950 focus:ring-amber-200" : "border-slate-300 bg-white text-slate-900 focus:ring-cyan-100"
                  }`}
                  style={{ textTransform: "uppercase" }}
                />
              </label>

              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                {pick("Actual Driver Name (IC / License)", "Nama Pemandu Sebenar (IC / Lesen)")}
                <input
                  value={driverName}
                  onChange={(event) => setDriverName(event.target.value)}
                  className={`mt-1.5 w-full rounded-2xl border px-3.5 py-3 text-sm font-semibold outline-none transition-all ${
                    hasDriverMismatch ? "border-amber-500 bg-amber-100/50 text-amber-950 focus:ring-amber-200" : "border-slate-300 bg-white text-slate-900 focus:ring-cyan-100"
                  }`}
                />
              </label>

              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                {pick("Security Remarks / Discrepancy Reason", "Catatan Keselamatan / Sebab Perbezaan")}
                <textarea
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  rows={2}
                  placeholder={hasVehicleMismatch || hasDriverMismatch ? pick("State reason for plate/driver discrepancy...", "Nyatakan sebab perbezaan plat/pemandu...") : pick("Additional security remarks (if any)...", "Catatan keselamatan tambahan (jika ada)...")}
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-cyan-100"
                />
              </label>
            </div>
          </div>

          {/* Giant Touch Target Action Buttons (52px+) */}
          <div className="mt-6 space-y-2.5">
            {gatePass.status === "READY_FOR_PICKUP" && (
              <TactileButton
                variant="amber"
                size="xl"
                fullWidth
                loading={pending}
                loadingText={pick("Recording Check-In...", "Merekod Daftar Masuk...")}
                icon={<LogIn className="h-5 w-5" />}
                onClick={() => transition("CHECKED_IN")}
              >
                {pick("Record Vehicle Check-In", "Rekod Daftar Masuk Kenderaan")}
              </TactileButton>
            )}

            {gatePass.status === "LOADING" && (
              <TactileButton
                variant="emerald"
                size="xl"
                fullWidth
                loading={pending}
                loadingText={pick("Recording Check-Out...", "Merekod Daftar Keluar...")}
                icon={<LogOut className="h-5 w-5" />}
                onClick={() => transition("CHECKED_OUT")}
              >
                {pick("Record Vehicle Check-Out", "Rekod Daftar Keluar Kenderaan")}
              </TactileButton>
            )}

            {gatePass.status === "CHECKED_OUT" && (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-100 border border-emerald-300 p-4 text-sm font-black text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" /> {pick("Vehicle Successfully Checked Out", "Kenderaan Berjaya Didaftar Keluar")}
              </div>
            )}

            {canReject && (
              <TactileButton
                variant="danger"
                size="sm"
                fullWidth
                disabled={pending || !remarks.trim()}
                onClick={() => transition("REJECTED")}
              >
                {pick("Deny Entry (Remarks Required)", "Tolak Kemasukan (Catatan Diperlukan)")}
              </TactileButton>
            )}
          </div>
        </section>
      </div>

      {/* Operational Rules Card */}
      <div className="rounded-2xl border border-cyan-200 bg-cyan-50/80 p-4 text-xs text-cyan-950 space-y-1">
        <div className="font-bold flex items-center gap-1.5 text-cyan-900">
          <ShieldCheck className="h-4 w-4 text-cyan-700 shrink-0" /> {pick("Gatepost Security Rules:", "Peraturan Keselamatan Pondok Pengawal:")}
        </div>
        <p>
          1. <strong>{pick("Check-In:", "Daftar Masuk:")}</strong> {pick("Confirm physical plate number before opening the entry barrier.", "Sahkan nombor plat fizikal sebelum membuka palang masuk.")}
        </p>
        <p>
          2. <strong>{pick("Check-Out:", "Daftar Keluar:")}</strong> {pick("Requires loading confirmation from Warehouse, at least 1 linked DO, and a posted pallet ledger record if pallets were used.", "Memerlukan pengesahan pemuatan daripada Gudang, sekurang-kurangnya 1 DO dipautkan, dan rekod lejar palet yang direkodkan jika palet digunakan.")}
        </p>
      </div>
    </div>
  )
}

function Info({ label, value, isHighlight }: { label: string; value: string; isHighlight?: boolean }) {
  return (
    <div className={`p-2 rounded-xl transition-colors ${isHighlight ? "bg-amber-100/60 border border-amber-300" : ""}`}>
      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`font-bold text-sm mt-0.5 ${isHighlight ? "text-amber-950 font-black" : "text-slate-800"}`}>
        {value}
      </div>
    </div>
  )
}
