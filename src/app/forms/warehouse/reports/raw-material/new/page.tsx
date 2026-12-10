export const dynamic = "force-dynamic"

import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { getCarryForwardPrefill } from "@/app/actions/warehouseRawMaterial"
import { RawMaterialForm } from "./RawMaterialForm"
import { getServerI18n } from "@/lib/i18n/server"

export default async function NewRawMaterialPage() {
  const session = await auth()
  if (!session) redirect("/login")
  const user = session.user as any
  const { pick } = await getServerI18n()

  const prefill = await getCarryForwardPrefill()
  const rows = prefill.success ? prefill.data!.rows : []
  const from = prefill.success ? prefill.data!.from : null

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/forms/warehouse/reports/raw-material"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {pick("Back to list", "Kembali ke senarai")}
        </Link>
        <h2 className="text-xl font-black uppercase tracking-tight mt-2">{pick("Daily Raw Material (Warehouse)", "Bahan Mentah Harian (Gudang)")}</h2>
        <p className="text-sm text-gray-500 font-medium">
          {pick(
            "SGMP/15/DRM (W) · Rev 2 · Quantity Stock Out feeds directly into Transfer In on the Daily Production Report.",
            "SGMP/15/DRM (W) · Rev 2 · Kuantiti Stok Keluar akan masuk terus ke Pindahan Masuk dalam Laporan Pengeluaran Harian."
          )}
        </p>
      </div>

      <RawMaterialForm
        prefillRows={rows}
        prefillFrom={from}
        defaultPreparedBy={user?.name || user?.email || ""}
      />
    </div>
  )
}
