import Link from "next/link"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { DEFAULT_COMPANY_PROFILE } from "@/lib/company-profile"
import { getServerI18n } from "@/lib/i18n/server"
import { PrintReportButton } from "./PrintReportButton"
import { ArrowLeft, Package, Wrench, DollarSign, ShieldCheck, Building2 } from "lucide-react"

export const dynamic = "force-dynamic"

export async function generateMetadata() {
  const { pick } = await getServerI18n()
  return {
    title: pick("Asset Summary Report | AIO System", "Laporan Ringkasan Aset | AIO System"),
  }
}

export default async function AssetSummaryReportPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["ASSETS"])) redirect("/dashboard")

  const { pick, tStatus, formatDate } = await getServerI18n()

  const now = new Date()
  const startOfYear = new Date(now.getFullYear(), 0, 1)

  const [assets, departments, ytdLogs] = await Promise.all([
    prisma.asset.findMany({
      include: { department: true, location: true },
      orderBy: { assetTag: "asc" },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.maintenanceLog.findMany({
      where: { date: { gte: startOfYear } },
      include: { asset: { select: { assetTag: true, name: true } } },
      orderBy: { date: "desc" },
    }),
  ])

  const registeredAssets = assets.filter(a => a.name !== "[Blank QR - Ready to Register]")
  const blankQrCount = assets.length - registeredAssets.length
  const totalValue = registeredAssets.reduce((sum, a) => sum + (a.price || 0), 0)
  const ytdMaintenanceCost = ytdLogs.reduce((sum, log) => sum + (log.cost || 0), 0)

  const statusCounts = {
    AVAILABLE: registeredAssets.filter(a => a.status === "AVAILABLE").length,
    ASSIGNED: registeredAssets.filter(a => a.status === "ASSIGNED").length,
    MAINTENANCE: registeredAssets.filter(a => a.status === "MAINTENANCE").length,
    RETIRED: registeredAssets.filter(a => a.status === "RETIRED").length,
  }

  const healthRate =
    registeredAssets.length === 0
      ? 100
      : ((statusCounts.AVAILABLE + statusCounts.ASSIGNED) / registeredAssets.length) * 100

  const deptSummary = departments
    .map(dept => {
      const deptAssets = registeredAssets.filter(a => a.departmentId === dept.id)
      const value = deptAssets.reduce((sum, a) => sum + (a.price || 0), 0)
      return {
        id: dept.id,
        code: dept.code || "-",
        name: dept.name,
        count: deptAssets.length,
        maintenanceCount: deptAssets.filter(a => a.status === "MAINTENANCE").length,
        value,
      }
    })
    .filter(d => d.count > 0)
    .sort((a, b) => b.count - a.count)

  const formatRM = (val: number) =>
    `RM ${val.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 print:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/assets"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition"
            title={pick("Back to Assets Dashboard", "Kembali ke Papan Pemuka Aset")}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900">
              {pick("Asset Registry & Health Report", "Laporan Daftar & Kesihatan Aset")}
            </h1>
            <p className="text-xs text-slate-500">
              {pick(
                "Printable summary of registered company assets and YTD maintenance spend.",
                "Ringkasan boleh cetak bagi aset syarikat berdaftar dan perbelanjaan penyelenggaraan YTD."
              )}
            </p>
          </div>
        </div>
        <PrintReportButton />
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden print:shadow-none print:border-none print:rounded-none">
        {/* Header */}
        <div className="bg-slate-900 text-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:bg-white print:text-slate-900 print:border-b-2 print:border-slate-900">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-400 print:text-slate-600">
              <ShieldCheck className="w-4 h-4" />
              {DEFAULT_COMPANY_PROFILE.brandName} • AIO System
            </div>
            <h2 className="text-2xl font-black mt-1">
              {pick("Company Asset Management Report", "Laporan Pengurusan Aset Syarikat")}
            </h2>
            <p className="text-xs text-slate-300 mt-1 print:text-slate-600">
              {DEFAULT_COMPANY_PROFILE.legalName} ({DEFAULT_COMPANY_PROFILE.registrationNo})
            </p>
          </div>
          <div className="text-left sm:text-right text-xs">
            <div className="text-slate-400 uppercase font-bold tracking-wider print:text-slate-500">
              {pick("Generated Date", "Tarikh Dijana")}
            </div>
            <div className="text-base font-black mt-0.5">{formatDate(now, "medium")}</div>
            <div className="text-slate-400 mt-0.5 print:text-slate-500">
              {pick("Prepared by:", "Disediakan oleh:")} {access.name || pick("Administrator", "Pentadbir")}
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
                <span>{pick("Registered Assets", "Aset Didaftarkan")}</span>
                <Package className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-3xl font-black text-slate-900 mt-2">{registeredAssets.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">
                {pick(`${blankQrCount} Blank QR pre-allocated`, `${blankQrCount} QR Kosong diperuntukkan`)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700 uppercase">
                <span>{pick("Operational Health", "Kesihatan Operasi")}</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-700 mt-2">{healthRate.toFixed(1)}%</div>
              <div className="text-[11px] text-emerald-700 mt-1">
                {statusCounts.AVAILABLE} {tStatus("AVAILABLE")} • {statusCounts.ASSIGNED} {tStatus("ASSIGNED")}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
              <div className="flex items-center justify-between text-xs font-bold text-blue-700 uppercase">
                <span>{pick("Total Asset Value", "Jumlah Nilai Aset")}</span>
                <DollarSign className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-xl font-black text-blue-900 mt-2 truncate">{formatRM(totalValue)}</div>
              <div className="text-[11px] text-blue-700 mt-1">
                {pick(`Across ${deptSummary.length} active departments`, `Merentasi ${deptSummary.length} jabatan aktif`)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
              <div className="flex items-center justify-between text-xs font-bold text-amber-800 uppercase">
                <span>{pick("Maintenance YTD", "Penyelenggaraan YTD")}</span>
                <Wrench className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xl font-black text-amber-900 mt-2 truncate">{formatRM(ytdMaintenanceCost)}</div>
              <div className="text-[11px] text-amber-800 mt-1">
                {statusCounts.MAINTENANCE} {pick("In Maintenance", "Dalam Penyelenggaraan")} • {statusCounts.RETIRED} {tStatus("RETIRED")}
              </div>
            </div>
          </div>

          {/* Department Breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 flex items-center gap-2 border-b border-slate-200 pb-2">
              <Building2 className="w-4 h-4 text-teal-600" />
              {pick("Asset Distribution by Department", "Taburan Aset mengikut Jabatan")}
            </h3>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">{pick("Code", "Kod")}</th>
                    <th className="px-4 py-3 text-left">{pick("Department", "Jabatan")}</th>
                    <th className="px-4 py-3 text-right">{pick("Registered", "Didaftarkan")}</th>
                    <th className="px-4 py-3 text-right">{pick("In Maintenance", "Dalam Penyelenggaraan")}</th>
                    <th className="px-4 py-3 text-right">{pick("Total Value", "Jumlah Nilai")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deptSummary.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 text-xs">
                        {pick("No registered assets recorded yet.", "Tiada aset berdaftar direkodkan lagi.")}
                      </td>
                    </tr>
                  ) : (
                    deptSummary.map(row => (
                      <tr key={row.id}>
                        <td className="px-4 py-3 font-mono font-bold text-xs text-teal-700">{row.code}</td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{row.name}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">{row.count}</td>
                        <td className="px-4 py-3 text-right font-semibold text-amber-700">{row.maintenanceCount}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800">{formatRM(row.value)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent YTD Maintenance Logs */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 flex items-center gap-2 border-b border-slate-200 pb-2">
              <Wrench className="w-4 h-4 text-amber-600" />
              {pick(`YTD Asset Maintenance Logs (${now.getFullYear()})`, `Log Penyelenggaraan Aset YTD (${now.getFullYear()})`)}
            </h3>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">{pick("Date", "Tarikh")}</th>
                    <th className="px-4 py-3 text-left">{pick("Asset", "Aset")}</th>
                    <th className="px-4 py-3 text-left">{pick("Description", "Penerangan")}</th>
                    <th className="px-4 py-3 text-left">{pick("Vendor", "Vendor")}</th>
                    <th className="px-4 py-3 text-right">{pick("Cost", "Kos")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ytdLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 text-xs">
                        {pick(
                          `No maintenance logs recorded in ${now.getFullYear()}.`,
                          `Tiada log penyelenggaraan direkodkan pada tahun ${now.getFullYear()}.`
                        )}
                      </td>
                    </tr>
                  ) : (
                    ytdLogs.map(log => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-xs font-medium text-slate-600 whitespace-nowrap">
                          {formatDate(log.date)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          <span className="font-mono text-xs text-teal-700 mr-1.5">{log.asset.assetTag}</span>
                          {log.asset.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{log.description}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{log.vendor || "-"}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                          {formatRM(log.cost || 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
            {pick(
              `Generated automatically by AIO System • ${DEFAULT_COMPANY_PROFILE.legalName}`,
              `Dijana secara automatik oleh AIO System • ${DEFAULT_COMPANY_PROFILE.legalName}`
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
