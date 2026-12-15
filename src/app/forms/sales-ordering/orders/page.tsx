export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { Printer } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { canViewSalesOrders, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"

const FILTERS = ["ALL", "AWAITING_INVOICE", "AWAITING_PAYMENT", "SUBMITTED_TO_WAREHOUSE", "FULFILLED"] as const

const statusTone: Record<string, string> = {
  AWAITING_INVOICE: "bg-amber-50 border-amber-200 text-amber-800",
  AWAITING_PAYMENT: "bg-orange-50 border-orange-200 text-orange-800",
  SUBMITTED_TO_WAREHOUSE: "bg-cyan-50 border-cyan-200 text-cyan-800",
  FULFILLED: "bg-emerald-50 border-emerald-200 text-emerald-700",
}
const paymentTone: Record<string, string> = {
  PAID: "text-emerald-700",
  PARTIAL: "text-orange-700",
  UNPAID: "text-slate-400",
}

export default async function SalesOrdersPage({ searchParams }: { searchParams?: Promise<{ status?: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canViewSalesOrders(access)) redirect(firstSalesOrderingPath(access))
  const { pick, tStatus, formatDate } = await getServerI18n()
  const requested = (await searchParams)?.status || "ALL"
  const filter = (FILTERS as readonly string[]).includes(requested) ? requested : "ALL"

  const [orders, counts] = await Promise.all([
    prisma.salesOrder.findMany({
      where: filter === "ALL" ? undefined : { status: filter },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        customer: true,
        items: { select: { id: true } },
        createdBy: { select: { name: true } },
        sourceDocument: { select: { logNo: true } },
        creditCheckCase: { select: { caseNo: true } },
      },
    }),
    prisma.salesOrder.groupBy({ by: ["status"], _count: { _all: true } }),
  ])
  const countFor = (status: string) =>
    status === "ALL" ? counts.reduce((n, c) => n + c._count._all, 0) : counts.find(c => c.status === status)?._count._all || 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-950">{pick("Sales Orders", "Pesanan Jualan (SO)")}</h2>
          <p className="mt-1 text-sm text-slate-500">{pick("Created automatically after PO-SOA approval. Finance attaches the invoice (and receipt for COD) before the warehouse can dispatch.", "Dicipta secara automatik selepas kelulusan PO-SOA. Kewangan melampirkan invois (dan resit untuk COD) sebelum gudang boleh menghantar.")}</p>
        </div>
        <a
          href="/api/sales-ordering/export/orders"
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-black text-white hover:bg-cyan-500 transition shadow-sm"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {pick("Export Excel", "Eksport Excel")}
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(f => (
          <Link
            key={f}
            href={f === "ALL" ? "/forms/sales-ordering/orders" : `/forms/sales-ordering/orders?status=${f}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-black transition ${
              filter === f ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f === "ALL" ? pick("All", "Semua") : tStatus(f)} <span className="opacity-60">({countFor(f)})</span>
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">{pick("SO Number", "Nombor SO")}</th>
                <th className="px-5 py-3">{pick("Customer", "Pelanggan")}</th>
                <th className="px-5 py-3">PO</th>
                <th className="px-5 py-3">{pick("Items", "Item")}</th>
                <th className="px-5 py-3">{pick("Total", "Jumlah")}</th>
                <th className="px-5 py-3">{pick("Status", "Status")}</th>
                <th className="px-5 py-3 text-right">{pick("Actions", "Tindakan")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-black text-slate-900">{order.internalSoNo}</p>
                    {(order.sourceDocument?.logNo || order.creditCheckCase?.caseNo) && (
                      <p className="font-mono text-[10px] text-slate-400">
                        {[order.sourceDocument?.logNo, order.creditCheckCase?.caseNo].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="text-xs text-slate-400">{formatDate(order.createdAt)}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-800">{order.customer.legalName}</p>
                    <p className="text-xs text-slate-400">{order.customer.customerCode}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600 font-mono text-xs">{order.poNumber || "-"}</td>
                  <td className="px-5 py-4 text-slate-600">{order.items.length}</td>
                  <td className="px-5 py-4 font-black text-slate-900">
                    RM {Number(order.grandTotal).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full border px-3 py-1 text-xs font-black whitespace-nowrap ${statusTone[order.status] || "bg-slate-50 border-slate-200 text-slate-700"}`}>
                      {tStatus(order.status)}
                    </span>
                    <p className={`mt-1.5 text-[10px] font-black uppercase ${paymentTone[order.paymentStatus] || "text-slate-400"}`}>
                      {tStatus(order.paymentStatus)}
                      {order.invoiceNo ? ` · ${order.invoiceNo}` : ""}
                      {!order.paymentRequired && order.paymentStatus !== "PAID" ? ` · ${pick("credit", "kredit")}` : ""}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2.5">
                      <a
                        href={`/api/sales-ordering/pdf/so/${order.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 hover:border-slate-950 hover:bg-slate-950 hover:text-white transition shadow-xs"
                        title={pick("Download / Print PDF", "Muat Turun / Cetak PDF")}
                      >
                        <Printer className="h-3.5 w-3.5" /> PDF
                      </a>
                      <Link
                        href={`/forms/sales-ordering/orders/${order.id}`}
                        className="rounded-lg bg-cyan-50 border border-cyan-200 px-3 py-1.5 text-xs font-black text-cyan-800 hover:bg-cyan-600 hover:text-white transition shadow-xs"
                      >
                        {pick("View", "Lihat")}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!orders.length && <p className="p-10 text-center text-sm text-slate-500">{pick("No Sales Orders yet.", "Tiada Pesanan Jualan (SO) lagi.")}</p>}
      </div>
    </div>
  )
}
