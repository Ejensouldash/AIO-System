export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { Printer } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { canAccessSalesOrderingTab, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"

export default async function SalesOrdersPage() {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessSalesOrderingTab(access, "orders")) redirect(firstSalesOrderingPath(access))
  const { pick, tStatus, formatDate } = await getServerI18n()
  const orders = await prisma.salesOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { customer: true, items: true, createdBy: { select: { name: true } } },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-950">{pick("Sales Orders", "Pesanan Jualan (SO)")}</h2>
          <p className="mt-1 text-sm text-slate-500">{pick("Commercial drafts only. Creating these records does not deduct stock.", "Draf komersial sahaja. Penciptaan rekod ini tidak menolak stok.")}</p>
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
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-black text-emerald-700">
                      {tStatus(order.status)}
                    </span>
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
