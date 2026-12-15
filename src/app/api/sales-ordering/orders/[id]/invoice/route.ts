export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { createHash } from "crypto"
import { prisma } from "@/lib/prisma"
import { putR2Object } from "@/lib/sales-ordering/r2"
import { FINANCE_MAX_FILE_SIZE, getOrderDocumentAccess } from "@/lib/sales-ordering/order-access"
import { detectFinanceFileType } from "@/lib/sales-ordering/receipt-reader"
import { recomputeSalesOrderFinance, SO_STATUS } from "@/lib/sales-ordering/so-service"
import { getServerI18n } from "@/lib/i18n/server"

export const runtime = "nodejs"
export const maxDuration = 60

const safeName = (name: string) => name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "invoice"

function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Finance attaches the UBS invoice to an approved Sales Order. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { pick } = await getServerI18n()
  const gate = await getOrderDocumentAccess()
  if (!gate?.canManageFinance) {
    return NextResponse.json({ error: pick("Finance access required.", "Akses Kewangan diperlukan.") }, { status: 403 })
  }
  const { id } = await context.params

  const order = await prisma.salesOrder.findUnique({ where: { id }, select: { id: true, status: true, internalSoNo: true } })
  if (!order) return NextResponse.json({ error: pick("Sales Order not found.", "Pesanan Jualan tidak ditemui.") }, { status: 404 })

  const form = await request.formData()
  const file = form.get("file") as File | null
  const invoiceNo = String(form.get("invoiceNo") || "").trim()
  const invoiceDate = parseDate(String(form.get("invoiceDate") || "").trim())
  const amountRaw = String(form.get("amount") || "").trim()
  const amount = amountRaw ? Number(amountRaw) : null
  const remarks = String(form.get("remarks") || "").trim()

  if (!file || !file.size) return NextResponse.json({ error: pick("Attach the invoice file.", "Lampirkan fail invois.") }, { status: 400 })
  if (file.size > FINANCE_MAX_FILE_SIZE) return NextResponse.json({ error: pick("File must be 15 MB or smaller.", "Fail mestilah 15 MB atau kurang.") }, { status: 400 })
  const mimeType = detectFinanceFileType(file.name, file.type)
  if (!mimeType) return NextResponse.json({ error: pick("Only PDF, JPG, PNG or WEBP files are allowed.", "Hanya fail PDF, JPG, PNG atau WEBP dibenarkan.") }, { status: 400 })
  if (!invoiceNo) return NextResponse.json({ error: pick("Invoice number (from UBS) is required.", "Nombor invois (daripada UBS) diperlukan.") }, { status: 400 })
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return NextResponse.json({ error: pick("Invalid invoice amount.", "Jumlah invois tidak sah.") }, { status: 400 })

  const duplicateInvoice = await prisma.salesOrderAttachment.findFirst({
    where: { kind: "INVOICE", invoiceNo: { equals: invoiceNo, mode: "insensitive" }, salesOrderId: { not: id } },
    select: { salesOrder: { select: { internalSoNo: true } } },
  })
  if (duplicateInvoice) {
    return NextResponse.json(
      { error: pick(`Invoice ${invoiceNo} is already attached to ${duplicateInvoice.salesOrder.internalSoNo}.`, `Invois ${invoiceNo} sudah dilampirkan pada ${duplicateInvoice.salesOrder.internalSoNo}.`) },
      { status: 409 },
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const fileHash = createHash("sha256").update(buffer).digest("hex")
  const objectKey = `sales-order-finance/${new Date().getUTCFullYear()}/${id}/invoice-${Date.now()}-${safeName(file.name)}`
  await putR2Object(objectKey, buffer, mimeType)

  const updated = await prisma.$transaction(async tx => {
    await tx.salesOrderAttachment.create({
      data: {
        salesOrderId: id,
        kind: "INVOICE",
        fileName: file.name,
        r2ObjectKey: objectKey,
        mimeType,
        fileSize: file.size,
        fileHash,
        invoiceNo,
        invoiceDate,
        amount,
        remarks: remarks || null,
        uploadedById: gate.access.userId,
      },
    })
    const so = await recomputeSalesOrderFinance(tx, id)
    await tx.auditLog.create({
      data: {
        userId: gate.access.userId,
        userName: gate.access.name || "Finance",
        action: "SALES_ORDER_INVOICE_ATTACHED",
        details: JSON.stringify({ salesOrderId: id, internalSoNo: order.internalSoNo, invoiceNo, newStatus: so.status }),
      },
    })
    return so
  })

  return NextResponse.json({
    success: true,
    status: updated.status,
    paymentRequired: updated.paymentRequired,
    releasedToWarehouse: updated.status === SO_STATUS.SUBMITTED_TO_WAREHOUSE,
  })
}
