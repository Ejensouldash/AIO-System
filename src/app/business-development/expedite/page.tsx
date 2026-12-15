export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import {
  canAccessBdExpedite,
  canDecideBdExpedite,
  canRequestBdExpedite,
  canSeeAllBdOrders,
  firstBdPath,
  getBdAccess,
} from "@/lib/business-development/access"
import { getBdOrderChain } from "@/lib/business-development/order-chain"
import { ExpediteClient, type ExpediteRow, type EligibleOrder } from "./ExpediteClient"

export default async function BdExpeditePage({ searchParams }: { searchParams: Promise<{ so?: string }> }) {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessBdExpedite(access)) redirect(firstBdPath(access))

  const { pick } = await getServerI18n()
  const { so } = await searchParams
  const seeAll = canSeeAllBdOrders(access) || canDecideBdExpedite(access)

  const [requests, chain] = await Promise.all([
    prisma.bdExpediteRequest.findMany({
      where: seeAll ? {} : { requestedById: access.userId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        requestedBy: { select: { name: true } },
        decidedBy: { select: { name: true } },
        salesOrder: {
          select: {
            id: true,
            internalSoNo: true,
            poNumber: true,
            status: true,
            paymentStatus: true,
            invoiceNo: true,
            customer: { select: { legalName: true } },
            sourceDocument: { select: { logNo: true } },
          },
        },
      },
    }),
    canRequestBdExpedite(access)
      ? getBdOrderChain({ userId: canSeeAllBdOrders(access) ? null : access.userId, take: 300 })
      : Promise.resolve([]),
  ])

  const eligible: EligibleOrder[] = chain
    .filter(r => r.salesOrderId && !r.openExpedite && r.stage !== "DISPATCHED" && r.stage !== "DELIVERED")
    .map(r => ({
      salesOrderId: r.salesOrderId!,
      label: `${r.soNo} · ${r.customerName || "-"}${r.poNumber ? ` · PO ${r.poNumber}` : ""}`,
    }))

  const rows: ExpediteRow[] = requests.map(r => ({
    id: r.id,
    referenceNo: r.referenceNo,
    status: r.status,
    neededBy: r.neededBy ? r.neededBy.toISOString().slice(0, 10) : null,
    urgencyNote: r.urgencyNote,
    decisionNote: r.decisionNote,
    requestedBy: r.requestedBy.name,
    requestedById: r.requestedById,
    decidedBy: r.decidedBy?.name || null,
    decidedAt: r.decidedAt?.toISOString() || null,
    createdAt: r.createdAt.toISOString(),
    soId: r.salesOrder.id,
    soNo: r.salesOrder.internalSoNo,
    soStatus: r.salesOrder.status,
    paymentStatus: r.salesOrder.paymentStatus,
    invoiceNo: r.salesOrder.invoiceNo,
    poNumber: r.salesOrder.poNumber,
    logNo: r.salesOrder.sourceDocument?.logNo || null,
    customerName: r.salesOrder.customer.legalName,
  }))

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{pick("Expedite Delivery", "Percepat Penghantaran")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            "Ask SOD to prioritise an urgent order. SOD approves it, or marks it QC Hold / Payment Hold.",
            "Minta SOD mengutamakan pesanan segera. SOD meluluskan, atau menandakan Tahanan QC / Tahanan Bayaran.",
          )}
        </p>
      </div>
      <ExpediteClient
        rows={rows}
        eligible={eligible}
        preselectSoId={so && eligible.some(e => e.salesOrderId === so) ? so : null}
        canRequest={canRequestBdExpedite(access)}
        canDecide={canDecideBdExpedite(access)}
        canCancelAll={canSeeAllBdOrders(access)}
        currentUserId={access.userId}
      />
    </div>
  )
}
