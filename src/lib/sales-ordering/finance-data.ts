import { prisma } from "@/lib/prisma"
import type { FinanceAttachment, FinanceOrder } from "@/components/sales-ordering/SalesOrderFinancePanel"

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null)
const isoDay = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null)

/** Serializable data for <SalesOrderFinancePanel /> (SO page, warehouse views). */
export async function getFinancePanelData(salesOrderId: string): Promise<{ order: FinanceOrder; attachments: FinanceAttachment[] } | null> {
  const so = await prisma.salesOrder.findUnique({
    where: { id: salesOrderId },
    include: {
      sourceDocument: { select: { id: true, logNo: true } },
      creditCheckCase: { select: { id: true, caseNo: true } },
      attachments: { orderBy: { createdAt: "asc" }, include: { uploadedBy: { select: { name: true } } } },
    },
  })
  if (!so) return null

  return {
    order: {
      id: so.id,
      internalSoNo: so.internalSoNo,
      status: so.status,
      paymentRequired: so.paymentRequired,
      paymentStatus: so.paymentStatus,
      paidTotal: Number(so.paidTotal || 0),
      grandTotal: Number(so.grandTotal || 0),
      currency: so.currency || "MYR",
      financeNotifiedAt: iso(so.financeNotifiedAt),
      logNo: so.sourceDocument?.logNo || null,
      intakeId: so.sourceDocument?.id || null,
      caseNo: so.creditCheckCase?.caseNo || null,
      creditCheckId: so.creditCheckCase?.id || null,
    },
    attachments: so.attachments.map(a => ({
      id: a.id,
      kind: a.kind,
      fileName: a.fileName,
      mimeType: a.mimeType,
      invoiceNo: a.invoiceNo,
      invoiceDate: isoDay(a.invoiceDate),
      amount: a.amount != null ? Number(a.amount) : null,
      paymentRef: a.paymentRef,
      paymentDate: isoDay(a.paymentDate),
      payerName: a.payerName,
      bankName: a.bankName,
      paymentMethod: a.paymentMethod,
      uploadedByName: a.uploadedBy?.name || null,
      createdAt: a.createdAt.toISOString(),
    })),
  }
}
