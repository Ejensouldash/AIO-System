export const dynamic = "force-dynamic"

import { Suspense } from "react"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ClipboardList, PackagePlus } from "lucide-react"
import { FormsTabs } from "@/components/forms/FormsTabs"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { ProductionReportsTable } from "@/components/forms/ProductionReportsTable"
import { getServerI18n } from "@/lib/i18n/server"

export const metadata = {
  title: "Production Dashboard",
}

async function AsyncReportsTable({ currentPage, pageSize }: { currentPage: number; pageSize: number }) {
  const { pick } = await getServerI18n()
  const [totalReports, reports] = await Promise.all([
    prisma.dailyReport.count(),
    prisma.dailyReport.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        date: true,
        time: true,
        shift: true,
        line: true,
        preparedBy: true,
        status: true,
      }
    })
  ])

  const totalPages = Math.max(1, Math.ceil(totalReports / pageSize))

  if (reports.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center flex flex-col items-center">
        <ClipboardList className="h-12 w-12 text-gray-300 mb-3" />
        <h3 className="text-lg font-medium text-gray-900">{pick("No Reports Found", "Tiada Laporan Ditemui")}</h3>
        <p className="text-gray-500 mt-1">{pick("Production reports submitted via the KAR Daily Report will appear here.", "Laporan pengeluaran yang dihantar melalui Laporan Harian KAR akan dipaparkan di sini.")}</p>
      </div>
    )
  }

  return (
    <ProductionReportsTable
      reports={reports}
      totalReports={totalReports}
      currentPage={currentPage}
      pageSize={pageSize}
      totalPages={totalPages}
    />
  )
}

function ReportsTableSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-4 animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
      <div className="h-12 bg-gray-100 rounded w-full"></div>
      <div className="h-12 bg-gray-100 rounded w-full"></div>
      <div className="h-12 bg-gray-100 rounded w-full"></div>
    </div>
  )
}

export default async function ProductionDashboard(props: {
  searchParams?: Promise<{ page?: string }>
}) {
  const resolvedParams = await props.searchParams
  const currentPage = Math.max(1, parseInt(resolvedParams?.page || "1", 10) || 1)
  const pageSize = 5

  // Check module access with live DB data (Superadmin gets all by default)
  const access = await getAccessInfo()
  if (!access) redirect("/login")

  if (!hasAnyModule(access, ["FORMS"])) {
    // /forms re-routes the user to whichever section they DO have access to
    redirect("/forms")
  }

  const { pick } = await getServerI18n()
  const hasHandoverAccess = hasAnyModule(access, ["HANDOVER"])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-10">
          <div className="flex items-center space-x-4 mb-2">
            <ClipboardList className="h-10 w-10 text-indigo-700" />
            <div>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tighter text-gray-900">
                {pick("Production Dashboard", "Papan Pemuka Pengeluaran")}
              </h1>
              <p className="font-bold text-gray-500 uppercase tracking-widest text-xs mt-1">
                {pick("Forms & Logging", "Borang & Rekod")}
              </p>
            </div>
          </div>
        </div>

        <FormsTabs role={access.isSuperAdmin ? "SUPERADMIN" : access.role} />

        {/* Module CTAs */}
        <div className={`grid grid-cols-1 ${hasHandoverAccess ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-8 mb-12`}>
          
          <div className="bg-gradient-to-br from-amber-900 via-amber-800 to-orange-900 rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col justify-between border border-amber-700/50 hover:-translate-y-1 transition-transform">
            <div className="relative z-10 mb-8">
              <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-amber-500/30 border border-amber-400/30 text-amber-100 text-xs font-bold uppercase tracking-widest mb-6 shadow-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 mr-2 animate-pulse"></span>
                {pick("Raw Materials", "Bahan Mentah")}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">{pick("Transfer In Forms", "Borang Pindahan Masuk")}</h2>
              <p className="text-amber-200 text-base font-medium max-w-md">
                {pick("Log real-time Delivery Orders (DO) for raw materials as they arrive from suppliers.", "Rekod Pesanan Penghantaran (DO) masa nyata bagi bahan mentah sebaik tiba daripada pembekal.")}
              </p>
            </div>
            <Link href="/forms/production/transfer-in" className="group flex items-center justify-center w-full bg-white text-amber-900 px-8 py-4 rounded-xl font-black text-lg hover:bg-amber-50 transition-colors shadow-lg uppercase tracking-wider">
              <PackagePlus className="h-6 w-6 mr-3" /> {pick("Log Incoming Stock", "Rekod Stok Masuk")}
            </Link>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-blue-900 rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col justify-between border border-indigo-700/50 hover:-translate-y-1 transition-transform">
            <div className="relative z-10 mb-8">
              <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-indigo-100 text-xs font-bold uppercase tracking-widest mb-6 shadow-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400 mr-2 animate-pulse"></span>
                {pick("Production Module", "Modul Pengeluaran")}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">{pick("Daily KAR", "Laporan Harian KAR")}</h2>
              <p className="text-indigo-200 text-base font-medium max-w-md">
                {pick("End-of-shift production logs, auto-syncing carry forward inventory to the warehouse.", "Rekod pengeluaran akhir syif dengan penyelarasan automatik baki inventori ke gudang.")}
              </p>
            </div>
            <Link href="/forms/production/daily-report" className="group flex items-center justify-center w-full bg-white text-indigo-900 px-8 py-4 rounded-xl font-black text-lg hover:bg-indigo-50 transition-colors shadow-lg uppercase tracking-wider">
              <ClipboardList className="h-6 w-6 mr-3" /> {pick("Start Shift Report", "Mula Laporan Syif")}
            </Link>
          </div>

          {hasHandoverAccess && (
            <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-green-900 rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden flex flex-col justify-between border border-emerald-700/50 hover:-translate-y-1 transition-transform">
              <div className="relative z-10 mb-8">
                <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-emerald-500/30 border border-emerald-400/30 text-emerald-100 text-xs font-bold uppercase tracking-widest mb-6 shadow-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400 mr-2 animate-pulse"></span>
                  {pick("Finished Goods", "Barang Siap")}
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">{pick("Handover Form", "Borang Serahan")}</h2>
                <p className="text-emerald-200 text-base font-medium max-w-md">
                  {pick("Production Handover Form to transfer finished goods to the warehouse and log direct deductions.", "Borang Serahan Pengeluaran untuk memindahkan barang siap ke gudang dan merekod potongan terus.")}
                </p>
              </div>
              <Link href="/forms/production/handover/new" className="group flex items-center justify-center w-full bg-white text-emerald-900 px-8 py-4 rounded-xl font-black text-lg hover:bg-emerald-50 transition-colors shadow-lg uppercase tracking-wider">
                <ClipboardList className="h-6 w-6 mr-3" /> {pick("Create Handover", "Cipta Serahan")}
              </Link>
            </div>
          )}
        </div>

        <div className="mb-6 flex items-center justify-between mt-12">
          <h2 className="text-2xl font-black uppercase tracking-tight text-gray-900 flex items-center">
            <ClipboardList className="w-6 h-6 mr-3 text-indigo-600" />
            {pick("Submitted Daily Reports", "Laporan Harian Dihantar")}
          </h2>
        </div>
        
        <Suspense fallback={<ReportsTableSkeleton />}>
          <AsyncReportsTable currentPage={currentPage} pageSize={pageSize} />
        </Suspense>

      </div>
    </div>
  )
}
