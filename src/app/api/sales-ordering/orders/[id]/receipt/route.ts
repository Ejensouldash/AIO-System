export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { deleteR2Object, moveR2Object, readR2Object } from "@/lib/sales-ordering/r2"
import { getOrderDocumentAccess } from "@/lib/sales-ordering/order-access"
import { detectFinanceFileType } from "@/lib/sales-ordering/receipt-reader"
import { recomputeSalesOrderFinance, SO_STATUS } from "@/lib/sales-ordering/so-service"
import { getServerI18n } from "@/lib/i18n/server"

export const runtime = "nodejs"
export const maxDuration = 60

type Body = {
  pendingKey?: string
  fileName?: string
  mimeType?: string
  fileSize?: number
  fileHash?: string
  paymentRef?: string
  paymentDate?: string
  amount?: number | string
  payerName?: string
  bankName?: string
  paymentMethod?: string
  remarks?: string
}

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "")

/** Step 2: user confirms the (auto-read, editable) receipt details → attach to the SO. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { pick } = await getServerI18n()
  const gate = await getOrderDocumentAccess()
  if (!gate?.canManageFinance) {
    return NextResponse.json({ error: pick("Finance access required.", "Akses Kewangan diperlukan.") }, { status: 403 })
  }
  const { id } = await context.params
  const body = (await request.json().catch(() => ({}))) as Body

  const order = await prisma.salesOrder.findUnique({
    where: { id },
    select: { id: true, internalSoNo: true, attachments: { where: { kind: "INVOICE" }, select: { id: true } } },
  })
  if (!order) return NextResponse.json({ error: pick("Sales Order not found.", "Pesanan Jualan tidak ditemui.") }, { status: 404 })
  if (order.attachments.length === 0) {
    return NextResponse.json({ error: pick("Attach the invoice before the payment receipt.", "Lampirkan invois sebelum resit pembayaran.") }, { status: 400 })
  }

  const pendingKey = text(body.pendingKey, 400)
  if (!pendingKey.startsWith(`sales-order-finance/pending/${id}/`) || pendingKey.includes("..")) {
    return NextResponse.json({ error: pick("Upload the receipt file again.", "Sila muat naik semula fail resit.") }, { status: 400 })
  }
  const fileName = text(body.fileName, 200) || "receipt"
  const mimeType = detectFinanceFileType(fileName, text(body.mimeType, 60))
  if (!mimeType) return NextResponse.json({ error: pick("Unsupported file type.", "Jenis fail tidak disokong.") }, { status: 400 })

  const paymentRef = text(body.paymentRef, 120)
  const paymentDateRaw = text(body.paymentDate, 10)
  const amount = Number(body.amount)
  if (!paymentRef) return NextResponse.json({ error: pick("Payment reference number is required.", "Nombor rujukan pembayaran diperlukan.") }, { status: 400 })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDateRaw)) return NextResponse.json({ error: pick("Payment date is required.", "Tarikh pembayaran diperlukan.") }, { status: 400 })
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: pick("Amount paid must be more than 0.", "Jumlah dibayar mestilah lebih daripada 0.") }, { status: 400 })

  const duplicateRef = await prisma.salesOrderAttachment.findFirst({
    where: { kind: "RECEIPT", paymentRef: { equals: paymentRef, mode: "insensitive" } },
    select: { salesOrder: { select: { internalSoNo: true } } },
  })
  if (duplicateRef) {
    return NextResponse.json(
      { error: pick(`Reference ${paymentRef} is already used on ${duplicateRef.salesOrder.internalSoNo}.`, `Rujukan ${paymentRef} sudah digunakan pada ${duplicateRef.salesOrder.internalSoNo}.`) },
      { status: 409 },
    )
  }

  // Original auto-read values (if any) for audit.
  let extractedData: unknown = null
  try {
    extractedData = JSON.parse((await readR2Object(`${pendingKey}.json`)).toString("utf8"))
  } catch {
    extractedData = null
  }

  const finalKey = pendingKey.replace("sales-order-finance/pending/", `sales-order-finance/${new Date().getUTCFullYear()}/`).replace(/\/([^/]+)$/, "/receipt-$1")
  try {
    await moveR2Object(pendingKey, finalKey, mimeType)
  } catch {
    return NextResponse.json({ error: pick("Receipt upload expired. Please upload the file again.", "Muat naik resit telah tamat. Sila muat naik semula.") }, { status: 400 })
  }
  await deleteR2Object(`${pendingKey}.json`).catch(() => undefined)

  const updated = await prisma.$transaction(async tx => {
    await tx.salesOrderAttachment.create({
      data: {
        salesOrderId: id,
        kind: "RECEIPT",
        fileName,
        r2ObjectKey: finalKey,
        mimeType,
        fileSize: Math.max(0, Math.round(Number(body.fileSize) || 0)),
        fileHash: text(body.fileHash, 64) || null,
        paymentRef,
        paymentDate: new Date(`${paymentDateRaw}T00:00:00.000Z`),
        amount: Math.round(amount * 100) / 100,
        payerName: text(body.payerName) || null,
        bankName: text(body.bankName, 120) || null,
        paymentMethod: text(body.paymentMethod, 30) || null,
        remarks: text(body.remarks, 1000) || null,
        ...(extractedData && typeof extractedData === "object" ? { extractedData: extractedData as object } : {}),
        uploadedById: gate.access.userId,
      },
    })
    const so = await recomputeSalesOrderFinance(tx, id)
    await tx.auditLog.create({
      data: {
        userId: gate.access.userId,
        userName: gate.access.name || "Finance",
        action: "SALES_ORDER_RECEIPT_ATTACHED",
        details: JSON.stringify({ salesOrderId: id, internalSoNo: order.internalSoNo, paymentRef, amount, newStatus: so.status, paymentStatus: so.paymentStatus }),
      },
    })
    return so
  })

  return NextResponse.json({
    success: true,
    status: updated.status,
    paymentStatus: updated.paymentStatus,
    releasedToWarehouse: updated.status === SO_STATUS.SUBMITTED_TO_WAREHOUSE,
  })
}
