export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { createHash } from "crypto"
import { prisma } from "@/lib/prisma"
import { putR2Object } from "@/lib/sales-ordering/r2"
import { FINANCE_MAX_FILE_SIZE, getOrderDocumentAccess } from "@/lib/sales-ordering/order-access"
import { detectFinanceFileType, readPaymentReceipt, type ReceiptDetails } from "@/lib/sales-ordering/receipt-reader"
import { getServerI18n } from "@/lib/i18n/server"

export const runtime = "nodejs"
export const maxDuration = 120

const safeName = (name: string) => name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "receipt"

/**
 * Step 1 of attaching a receipt: store the file in a pending slot and auto-read its details.
 * Nothing is attached to the Sales Order until the user confirms (POST ../receipt).
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { pick } = await getServerI18n()
  const gate = await getOrderDocumentAccess()
  if (!gate?.canManageFinance) {
    return NextResponse.json({ error: pick("Finance access required.", "Akses Kewangan diperlukan.") }, { status: 403 })
  }
  const { id } = await context.params
  const order = await prisma.salesOrder.findUnique({ where: { id }, select: { id: true, grandTotal: true } })
  if (!order) return NextResponse.json({ error: pick("Sales Order not found.", "Pesanan Jualan tidak ditemui.") }, { status: 404 })

  const form = await request.formData()
  const file = form.get("file") as File | null
  if (!file || !file.size) return NextResponse.json({ error: pick("Attach the receipt file.", "Lampirkan fail resit.") }, { status: 400 })
  if (file.size > FINANCE_MAX_FILE_SIZE) return NextResponse.json({ error: pick("File must be 15 MB or smaller.", "Fail mestilah 15 MB atau kurang.") }, { status: 400 })
  const mimeType = detectFinanceFileType(file.name, file.type)
  if (!mimeType) return NextResponse.json({ error: pick("Only PDF, JPG, PNG or WEBP files are allowed.", "Hanya fail PDF, JPG, PNG atau WEBP dibenarkan.") }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const fileHash = createHash("sha256").update(buffer).digest("hex")

  const sameFile = await prisma.salesOrderAttachment.findFirst({
    where: { kind: "RECEIPT", fileHash },
    select: { salesOrder: { select: { internalSoNo: true } } },
  })
  if (sameFile) {
    return NextResponse.json(
      { error: pick(`This receipt file is already attached to ${sameFile.salesOrder.internalSoNo}.`, `Fail resit ini sudah dilampirkan pada ${sameFile.salesOrder.internalSoNo}.`) },
      { status: 409 },
    )
  }

  const pendingKey = `sales-order-finance/pending/${id}/${crypto.randomUUID()}-${safeName(file.name)}`
  await putR2Object(pendingKey, buffer, mimeType)

  let details: ReceiptDetails | null = null
  let readError: string | null = null
  try {
    details = await readPaymentReceipt(buffer, mimeType)
    // Sidecar keeps the original auto-read values server-side for audit.
    await putR2Object(`${pendingKey}.json`, Buffer.from(JSON.stringify(details)), "application/json")
  } catch (error) {
    console.error("Receipt auto-read failed", error)
    readError = pick("Details could not be read automatically. Please fill them in.", "Butiran tidak dapat dibaca secara automatik. Sila isi secara manual.")
  }

  const duplicateRef = details?.paymentRef
    ? await prisma.salesOrderAttachment.findFirst({
        where: { kind: "RECEIPT", paymentRef: { equals: details.paymentRef, mode: "insensitive" } },
        select: { salesOrder: { select: { internalSoNo: true } } },
      })
    : null

  return NextResponse.json({
    success: true,
    pending: { key: pendingKey, fileName: file.name, mimeType, fileSize: file.size, fileHash },
    details,
    readError,
    orderTotal: Number(order.grandTotal || 0),
    duplicateRefSo: duplicateRef?.salesOrder.internalSoNo || null,
  })
}
