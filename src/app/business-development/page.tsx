export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { Briefcase, FileUp, ListChecks, Zap, FolderOpen, ArrowRight } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import {
  canAccessBdCustomers,
  canAccessBdExpedite,
  canAccessBdTracking,
  canSeeAllBdOrders,
  canSubmitBdPo,
  canViewBdDashboard,
  firstBdPath,
  getBdAccess,
} from "@/lib/business-development/access"
import { countByStage, getBdOrderChain, type BdStage } from "@/lib/business-development/order-chain"
import { canViewSalesOrders } from "@/lib/sales-ordering/access"
import { BdOrderTable } from "@/components/business-development/BdOrderTable"
import { bdStageClass, bdStageLabel } from "@/components/business-development/stage"

export default async function BdDashboardPage() {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canViewBdDashboard(access)) redirect(firstBdPath(access))

  const { pick, formatDate } = await getServerI18n()
  const seeAll = canSeeAllBdOrders(access)
  const rows = await getBdOrderChain({ userId: seeAll ? null : access.userId, take: 300 })
  const counts = countByStage(rows)
  const openExpedite = await prisma.bdExpediteRequest.count({
    where: { status: "PENDING", ...(seeAll ? {} : { requestedById: access.userId }) },
  })

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const thisMonth = rows.filter(r => new Date(r.submittedAt) >= monthStart)
  const monthValue = thisMonth.reduce((s, r) => s + (r.grandTotal || 0), 0)

  const cards: { label: string; value: string; hint: string; tone: string }[] = [
    { label: pick("POs this month", "PO bulan ini"), value: String(thisMonth.length), hint: pick(`SO value RM ${monthValue.toLocaleString("en-MY", { maximumFractionDigits: 0 })}`, `Nilai SO RM ${monthValue.toLocaleString("en-MY", { maximumFractionDigits: 0 })}`), tone: "from-teal-500 to-cyan-600" },
    { label: pick("In PO-SOA Check", "Dalam Semakan PO-SOA"), value: String(counts.SUBMITTED + counts.PO_SOA_CHECK + counts.ON_HOLD), hint: pick(`${counts.ON_HOLD} on hold`, `${counts.ON_HOLD} ditahan`), tone: "from-violet-500 to-indigo-600" },
    { label: pick("Waiting on Finance", "Menunggu Kewangan"), value: String(counts.AWAITING_INVOICE + counts.AWAITING_PAYMENT), hint: pick(`${counts.AWAITING_PAYMENT} awaiting payment`, `${counts.AWAITING_PAYMENT} menunggu bayaran`), tone: "from-amber-500 to-orange-600" },
    { label: pick("At warehouse / dispatched", "Di gudang / dihantar"), value: String(counts.AT_WAREHOUSE + counts.DISPATCHED + counts.DELIVERED), hint: pick(`${openExpedite} expedite pending`, `${openExpedite} percepatan menunggu`), tone: "from-emerald-500 to-teal-600" },
  ]

  const quickLinks = [
    canSubmitBdPo(access) && { href: "/business-development/submit-po", label: pick("Submit PO", "Hantar PO"), icon: FileUp },
    canAccessBdTracking(access) && { href: "/business-development/tracking", label: pick("PO & SO Tracking", "Jejak PO & SO"), icon: ListChecks },
    canAccessBdExpedite(access) && { href: "/business-development/expedite", label: pick("Expedite Delivery", "Percepat Penghantaran"), icon: Zap },
    canAccessBdCustomers(access) && { href: "/business-development/customers", label: pick("Customer Filing", "Fail Pelanggan"), icon: FolderOpen },
  ].filter(Boolean) as { href: string; label: string; icon: typeof FileUp }[]

  const pipeline: BdStage[] = ["SUBMITTED", "PO_SOA_CHECK", "ON_HOLD", "AWAITING_INVOICE", "AWAITING_PAYMENT", "AT_WAREHOUSE", "DISPATCHED", "DELIVERED", "REJECTED"]

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-teal-700">
            <Briefcase className="h-4 w-4" /> {pick("Business Development", "Pembangunan Perniagaan")}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">{pick("BD Dashboard", "Papan Pemuka BD")}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {seeAll
              ? pick("All POs submitted by the BD team.", "Semua PO yang dihantar oleh pasukan BD.")
              : pick("Your submitted POs and where each one is now.", "PO yang anda hantar dan status terkini setiap satu.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickLinks.map(l => (
            <Link key={l.href} href={l.href} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50">
              <l.icon className="h-4 w-4 text-teal-600" /> {l.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(c => (
          <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 h-1.5 w-12 rounded-full bg-gradient-to-r ${c.tone}`} />
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{c.label}</p>
            <p className="mt-1 text-3xl font-black text-slate-900">{c.value}</p>
            <p className="mt-1 text-xs text-slate-500">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">{pick("Pipeline", "Saluran")}</p>
        <div className="flex flex-wrap gap-2">
          {pipeline.map(s => (
            <Link key={s} href={`/business-development/tracking?stage=${s}`} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-black ${bdStageClass(s)} hover:opacity-80`}>
              {bdStageLabel(s, pick)} <span className="rounded-full bg-white/70 px-1.5">{counts[s]}</span>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-700">{pick("Latest POs", "PO Terkini")}</h2>
          {canAccessBdTracking(access) && (
            <Link href="/business-development/tracking" className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline">
              {pick("View all", "Lihat semua")} <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
        <BdOrderTable
          rows={rows.slice(0, 10)}
          pick={pick}
          formatDate={d => formatDate(d)}
          showSubmitter={seeAll}
          canOpenSalesOrder={canViewSalesOrders(access)}
        />
      </div>
    </div>
  )
}
