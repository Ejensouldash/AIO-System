import Link from "next/link"
import { ArrowRight, FileText, Zap } from "lucide-react"
import type { BdOrderRow } from "@/lib/business-development/order-chain"
import { bdStageClass, bdStageLabel, expediteStatusLabel } from "./stage"

type Pick = (en: string, bm: string) => string

/** Server-rendered table of POs with their LOG → PSC → SO → Invoice → DO chain. */
export function BdOrderTable({
  rows,
  pick,
  formatDate,
  showSubmitter = false,
  canExpedite = false,
  canOpenSalesOrder = false,
}: {
  rows: BdOrderRow[]
  pick: Pick
  formatDate: (d: string) => string
  showSubmitter?: boolean
  canExpedite?: boolean
  canOpenSalesOrder?: boolean
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        {pick("No purchase orders found.", "Tiada pesanan pembelian ditemui.")}
      </div>
    )
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">{pick("LOG / PO", "LOG / PO")}</th>
            <th className="px-4 py-3">{pick("Customer", "Pelanggan")}</th>
            <th className="px-4 py-3">PSC</th>
            <th className="px-4 py-3">SO</th>
            <th className="px-4 py-3">{pick("Invoice / Payment", "Invois / Bayaran")}</th>
            <th className="px-4 py-3">DO</th>
            <th className="px-4 py-3">{pick("Stage", "Peringkat")}</th>
            {canExpedite && <th className="px-4 py-3" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(r => (
            <tr key={r.intakeId} className="align-top hover:bg-slate-50/60">
              <td className="px-4 py-3">
                <p className="font-mono text-xs font-black text-slate-900">{r.logNo || "—"}</p>
                <p className="mt-0.5 font-semibold text-slate-700">{r.poNumber || r.fileName}</p>
                <p className="text-[11px] text-slate-400">
                  {formatDate(r.submittedAt)}
                  {showSubmitter && r.submittedBy ? ` · ${r.submittedBy}` : ""}
                  {r.source === "SOD" ? ` · SOD` : ""}
                </p>
              </td>
              <td className="px-4 py-3 text-slate-700">{r.customerName || <span className="text-slate-400">{pick("Being read…", "Sedang dibaca…")}</span>}</td>
              <td className="px-4 py-3 font-mono text-xs text-slate-700">{r.caseNo || "—"}</td>
              <td className="px-4 py-3">
                {r.soNo ? (
                  canOpenSalesOrder && r.salesOrderId ? (
                    <Link href={`/forms/sales-ordering/orders/${r.salesOrderId}`} className="font-mono text-xs font-bold text-cyan-700 hover:underline">
                      {r.soNo}
                    </Link>
                  ) : r.salesOrderId ? (
                    <a href={`/api/sales-ordering/pdf/so/${r.salesOrderId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs font-bold text-cyan-700 hover:underline">
                      <FileText className="h-3 w-3" /> {r.soNo}
                    </a>
                  ) : (
                    <span className="font-mono text-xs">{r.soNo}</span>
                  )
                ) : (
                  "—"
                )}
                {r.grandTotal != null && <p className="text-[11px] text-slate-500">RM {r.grandTotal.toLocaleString("en-MY", { minimumFractionDigits: 2 })}</p>}
              </td>
              <td className="px-4 py-3 text-xs">
                {r.invoiceNo ? <p className="font-mono font-bold text-slate-800">{r.invoiceNo}</p> : <p className="text-slate-400">—</p>}
                {r.paymentStatus && (
                  <p className={r.paymentStatus === "PAID" ? "font-bold text-emerald-700" : "text-slate-500"}>
                    {r.paymentStatus === "PAID" ? pick("Paid", "Dibayar") : r.paymentStatus === "PARTIAL" ? pick("Partially paid", "Dibayar sebahagian") : pick("Unpaid", "Belum dibayar")}
                    {r.paymentRequired === false && r.paymentStatus !== "PAID" ? ` · ${pick("credit", "kredit")}` : ""}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-xs">
                {r.deliveryOrders.length === 0 ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  r.deliveryOrders.map(d => (
                    <p key={d.doNumber}>
                      <span className="font-mono font-bold text-slate-800">{d.doNumber}</span>{" "}
                      <span className="text-slate-500">{d.status}</span>
                    </p>
                  ))
                )}
              </td>
              <td className="px-4 py-3">
                <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-black ${bdStageClass(r.stage)}`}>
                  {bdStageLabel(r.stage, pick)}
                </span>
                {r.openExpedite && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-orange-700">
                    <Zap className="h-3 w-3" /> {r.openExpedite.referenceNo} · {expediteStatusLabel(r.openExpedite.status, pick)}
                  </p>
                )}
              </td>
              {canExpedite && (
                <td className="px-4 py-3 text-right">
                  {r.salesOrderId && !r.openExpedite && r.stage !== "DISPATCHED" && r.stage !== "DELIVERED" && (
                    <Link
                      href={`/business-development/expedite?so=${r.salesOrderId}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-black text-orange-700 hover:bg-orange-100"
                    >
                      {pick("Expedite", "Percepat")} <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
