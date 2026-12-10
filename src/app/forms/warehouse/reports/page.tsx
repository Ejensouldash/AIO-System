export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { FileText, CalendarDays, Archive, PackageSearch } from "lucide-react"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"

export default async function ReportsDashboard() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  const { pick } = await getServerI18n()

  // Withdrawal-only users have one screen here; the other three reports are warehouse business.
  const fullWarehouse = hasAnyModule(access, ["WAREHOUSE"])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black uppercase tracking-tight">
          {fullWarehouse ? pick("Warehouse Reports", "Laporan Gudang") : pick("Daily Raw Material", "Bahan Mentah Harian")}
        </h2>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${fullWarehouse ? "md:grid-cols-2 xl:grid-cols-4" : "md:max-w-md"}`}>
        <Link href="/forms/warehouse/reports/raw-material" className="block group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:border-amber-500 hover:shadow-md transition-all h-full">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <PackageSearch className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{pick("Daily Raw Material", "Bahan Mentah Harian")}</h3>
            <p className="text-sm text-gray-500">
              {pick(
                "SGMP-15. Warehouse raw material balance log. Stock Out quantities feed directly into Transfer In on the Daily Production Report.",
                "SGMP-15. Rekod baki bahan mentah gudang. Kuantiti Stok Keluar terus masuk ke Pindahan Masuk dalam Laporan Pengeluaran Harian."
              )}
            </p>
          </div>
        </Link>

        {fullWarehouse && (
        <>
        <Link href="/forms/warehouse/reports/daily" className="block group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all h-full">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <CalendarDays className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{pick("Daily Distribution Report", "Laporan Penghantaran Harian")}</h3>
            <p className="text-sm text-gray-500">{pick("View and print daily finished goods distribution records.", "Lihat dan cetak rekod pengedaran barangan siap harian.")}</p>
          </div>
        </Link>

        <Link href="/forms/warehouse/reports/monthly" className="block group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:border-purple-500 hover:shadow-md transition-all h-full">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{pick("Monthly Finished Goods", "Laporan Bulanan Barangan Siap")}</h3>
            <p className="text-sm text-gray-500">{pick("Auto-generated monthly report with opening and closing balances.", "Laporan bulanan dijana automatik dengan baki permulaan dan penutup.")}</p>
          </div>
        </Link>

        <Link href="/forms/warehouse/reports/opening-stock" className="block group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:border-emerald-500 hover:shadow-md transition-all h-full">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Archive className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{pick("System Initialization", "Permulaan Sistem (Stok Permulaan)")}</h3>
            <p className="text-sm text-gray-500">{pick("Set initial opening stock for the very first month of deployment.", "Tetapkan stok permulaan bagi bulan pertama penggunaan sistem.")}</p>
          </div>
        </Link>
        </>
        )}
      </div>
    </div>
  )
}
