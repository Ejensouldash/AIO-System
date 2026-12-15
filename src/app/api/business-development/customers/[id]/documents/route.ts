export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canAccessBdCustomers, getBdAccess } from "@/lib/business-development/access"
import { BD_DOCUMENT_CATEGORIES, BD_DOCUMENT_MAX_SIZE, BD_DOCUMENT_MIME } from "@/lib/business-development/documents"
import { putR2Object, safePdfName } from "@/lib/sales-ordering/r2"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getBdAccess()
  if (!access || !canAccessBdCustomers(access)) return NextResponse.json({ error: "Customer filing access required." }, { status: 403 })

  const { id: customerId } = await params
  const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true, legalName: true } })
  if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 })

  const form = await request.formData()
  const file = form.get("file") as File | null
  if (!file || !file.size) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 })
  if (file.size > BD_DOCUMENT_MAX_SIZE) return NextResponse.json({ error: "File must be 20 MB or smaller." }, { status: 400 })

  const ext = file.name.split(".").pop()?.toLowerCase() || ""
  const mimeType = BD_DOCUMENT_MIME[ext]
  if (!mimeType) return NextResponse.json({ error: "Allowed: PDF, JPG, PNG, WEBP, XLSX, DOCX." }, { status: 400 })

  const categoryRaw = String(form.get("category") || "OTHER")
  const category = (BD_DOCUMENT_CATEGORIES as readonly string[]).includes(categoryRaw) ? categoryRaw : "OTHER"
  const title = String(form.get("title") || "").trim() || file.name
  const documentNumber = String(form.get("documentNumber") || "").trim() || null
  const documentDateRaw = String(form.get("documentDate") || "").trim()
  const documentDate = /^\d{4}-\d{2}-\d{2}$/.test(documentDateRaw) ? new Date(`${documentDateRaw}T00:00:00Z`) : null
  const remarks = String(form.get("remarks") || "").trim() || null

  const docId = crypto.randomUUID()
  const key = `bd-customer-documents/${customerId}/${docId}-${safePdfName(file.name)}`
  await putR2Object(key, Buffer.from(await file.arrayBuffer()), mimeType)

  const doc = await prisma.bdCustomerDocument.create({
    data: {
      id: docId,
      customerId,
      category,
      title: title.slice(0, 200),
      documentNumber,
      documentDate,
      fileName: file.name,
      r2ObjectKey: key,
      mimeType,
      fileSize: file.size,
      remarks,
      uploadedById: access.userId,
    },
    select: { id: true },
  })
  await prisma.auditLog
    .create({ data: { userId: access.userId, userName: access.name || "BD", action: "BD_CUSTOMER_DOCUMENT_UPLOADED", details: `${customer.legalName} · ${category} · ${file.name}` } })
    .catch(() => null)

  return NextResponse.json({ id: doc.id })
}
