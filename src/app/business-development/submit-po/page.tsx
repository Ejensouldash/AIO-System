export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { getServerI18n } from "@/lib/i18n/server"
import { canSubmitBdPo, firstBdPath, getBdAccess } from "@/lib/business-development/access"
import { getBdOrderChain } from "@/lib/business-development/order-chain"
import { BdOrderTable } from "@/components/business-development/BdOrderTable"
import { canViewSalesOrders } from "@/lib/sales-ordering/access"
import { SubmitPoClient } from "./SubmitPoClient"

export default async function BdSubmitPoPage() {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canSubmitBdPo(access)) redirect(firstBdPath(access))

  const { pick, formatDate } = await getServerI18n()
  const mine = await getBdOrderChain({ userId: access.userId, take: 15 })

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{pick("Submit Purchase Order (PO)", "Hantar Pesanan Pembelian (PO)")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            "Upload the customer's PO. It gets a LOG number and goes straight to the Sales Order team for PO-SOA Check.",
            "Muat naik PO pelanggan. PO akan diberi nombor LOG dan terus ke pasukan Pesanan Jualan untuk Semakan PO-SOA.",
          )}
        </p>
      </div>
      <SubmitPoClient />
      <div>
        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-slate-700">{pick("My recent submissions", "Hantaran terkini saya")}</h2>
        <BdOrderTable rows={mine} pick={pick} formatDate={d => formatDate(d)} canOpenSalesOrder={canViewSalesOrders(access)} />
      </div>
    </div>
  )
}
