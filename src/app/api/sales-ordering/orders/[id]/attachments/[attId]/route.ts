export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createFileViewUrl, deleteR2Object } from "@/lib/sales-ordering/r2"
import { getOrderDocumentAccess } from "@/lib/sales-ordering/order-access"
import { recomputeSalesOrderFinance, SO_STATUS } from "@/lib/sales-ordering/so-service"
import { getServerI18n } from "@/lib/i18n/server"

export const runtime = "nodejs"

type Ctx = { params: Promise<{ id: string; attId: string }> }

/** View an invoice / receipt: SOD and Warehouse users. Redirects to a short-lived signed URL. */
export async function GET(_request: Request, context: Ctx) {
  const gate = await getOrderDocumentAccess()
  if (!gate?.canView) return NextResponse.json({ error: "Access denied." }, { status: 403 })
  const { id, attId } = await context.params
  const att = await prisma.salesOrderAttachment.findFirst({ where: { id: attId, salesOrderId: id } })
  if (!att) return NextResponse.json({ error: "Attachment not found." }, { status: 404 })
  const url = await createFileViewUrl(att.r2ObjectKey, att.mimeType, att.fileName)
  return NextResponse.redirect(url)
}

/** Remove a wrong attachment while the order is still in the finance stage. */
export async function DELETE(_request: Request, context: Ctx) {
  const { pick } = await getServerI18n()
  const gate = await getOrderDocumentAccess()
  if (!gate?.canManageFinance) return NextResponse.json({ error: pick("Finance access required.", "Akses Kewangan diperlukan.") }, { status: 403 })
  const { id, attId } = await context.params

  const att = await prisma.salesOrderAttachment.findFirst({
    where: { id: attId, salesOrderId: id },
    include: { salesOrder: { select: { status: true, internalSoNo: true } } },
  })
  if (!att) return NextResponse.json({ error: pick("Attachment not found.", "Lampiran tidak ditemui.") }, { status: 404 })

  const inFinanceStage = att.salesOrder.status === SO_STATUS.AWAITING_INVOICE || att.salesOrder.status === SO_STATUS.AWAITING_PAYMENT
  // Invoices are locked once the order reached the warehouse; receipts can still be corrected.
  if (att.kind === "INVOICE" && !inFinanceStage) {
    return NextResponse.json(
      { error: pick("The invoice is locked because the order has been released to the warehouse.", "Invois dikunci kerana pesanan telah dilepaskan ke gudang.") },
      { status: 409 },
    )
  }

  await prisma.$transaction(async tx => {
    await tx.salesOrderAttachment.delete({ where: { id: attId } })
    await recomputeSalesOrderFinance(tx, id)
    await tx.auditLog.create({
      data: {
        userId: gate.access.userId,
        userName: gate.access.name || "Finance",
        action: "SALES_ORDER_ATTACHMENT_DELETED",
        details: JSON.stringify({ salesOrderId: id, internalSoNo: att.salesOrder.internalSoNo, kind: att.kind, invoiceNo: att.invoiceNo, paymentRef: att.paymentRef }),
      },
    })
  })
  await deleteR2Object(att.r2ObjectKey).catch(() => undefined)
  return NextResponse.json({ success: true })
}
