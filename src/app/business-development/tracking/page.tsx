export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { Search } from "lucide-react"
import { getServerI18n } from "@/lib/i18n/server"
import {
  canAccessBdTracking,
  canDecideBdExpedite,
  canRequestBdExpedite,
  canSeeAllBdOrders,
  firstBdPath,
  getBdAccess,
} from "@/lib/business-development/access"
import { BD_STAGES, countByStage, getBdOrderChain, type BdStage } from "@/lib/business-development/order-chain"
import { canViewSalesOrders } from "@/lib/sales-ordering/access"
import { BdOrderTable } from "@/components/business-development/BdOrderTable"
import { bdStageClass, bdStageLabel } from "@/components/business-development/stage"

export default async function BdTrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; stage?: string; scope?: string }>
}) {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessBdTracking(access)) redirect(firstBdPath(access))

  const { pick, formatDate } = await getServerI18n()
  const sp = await searchParams
  const q = sp.q?.trim() || ""
  const stage = BD_STAGES.includes(sp.stage as BdStage) ? (sp.stage as BdStage) : null
  const seeAll = canSeeAllBdOrders(access) || canDecideBdExpedite(access)
  const includeSod = seeAll && sp.scope === "all"

  const rows = await getBdOrderChain({ userId: seeAll ? null : access.userId, includeSod, search: q, take: 400 })
  const counts = countByStage(rows)
  const visible = stage ? rows.filter(r => r.stage === stage) : rows

  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams()
    const next = { q: q || null, stage, scope: includeSod ? "all" : null, ...patch }
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v)
    const s = p.toString()
    return `/business-development/tracking${s ? `?${s}` : ""}`
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{pick("PO & SO Tracking", "Jejak PO & SO")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            "Follow every PO from LOG number through PO-SOA Check, Sales Order, Invoice, Payment and Delivery Order.",
            "Ikuti setiap PO dari nombor LOG melalui Semakan PO-SOA, Pesanan Jualan, Invois, Bayaran dan Pesanan Penghantaran.",
          )}
        </p>
      </div>

      <form className="flex flex-wrap items-center gap-2" action="/business-development/tracking">
        <div className="relative min-w-[260px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder={pick("Search LOG, PSC, SO, PO, invoice or customer…", "Cari LOG, PSC, SO, PO, invois atau pelanggan…")}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
        {stage && <input type="hidden" name="stage" value={stage} />}
        {includeSod && <input type="hidden" name="scope" value="all" />}
        <button className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700">{pick("Search", "Cari")}</button>
        {seeAll && (
          <Link href={href({ scope: includeSod ? null : "all" })} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
            {includeSod ? pick("BD submissions only", "Hantaran BD sahaja") : pick("Include SOD uploads", "Termasuk muat naik SOD")}
          </Link>
        )}
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href={href({ stage: null })} className={`rounded-full border px-3 py-1 text-xs font-black ${!stage ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
          {pick("All", "Semua")} ({rows.length})
        </Link>
        {BD_STAGES.map(s => (
          <Link key={s} href={href({ stage: s })} className={`rounded-full border px-3 py-1 text-xs font-black ${stage === s ? "ring-2 ring-slate-900/30" : ""} ${bdStageClass(s)}`}>
            {bdStageLabel(s, pick)} ({counts[s]})
          </Link>
        ))}
      </div>

      <BdOrderTable
        rows={visible}
        pick={pick}
        formatDate={d => formatDate(d)}
        showSubmitter={seeAll}
        canExpedite={canRequestBdExpedite(access)}
        canOpenSalesOrder={canViewSalesOrders(access)}
      />
    </div>
  )
}
