export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canAccessBdCustomers, canSeeAllBdOrders, getBdAccess } from "@/lib/business-development/access"
import { createFileViewUrl, deleteR2Object } from "@/lib/sales-ordering/r2"

export const runtime = "nodejs"

export async function GET(_req: Request, { params }: { params: Promise<{ docId: string }> }) {
  const access = await getBdAccess()
  if (!access || !canAccessBdCustomers(access)) return new NextResponse("Access denied", { status: 403 })
  const { docId } = await params
  const doc = await prisma.bdCustomerDocument.findUnique({ where: { id: docId }, select: { r2ObjectKey: true, mimeType: true, fileName: true } })
  if (!doc) return new NextResponse("Not found", { status: 404 })
  const url = await createFileViewUrl(doc.r2ObjectKey, doc.mimeType, doc.fileName)
  return NextResponse.redirect(url)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ docId: string }> }) {
  const access = await getBdAccess()
  if (!access || !canAccessBdCustomers(access)) return NextResponse.json({ error: "Access denied." }, { status: 403 })
  const { docId } = await params
  const doc = await prisma.bdCustomerDocument.findUnique({
    where: { id: docId },
    select: { r2ObjectKey: true, uploadedById: true, fileName: true, customer: { select: { legalName: true } } },
  })
  if (!doc) return NextResponse.json({ error: "Not found." }, { status: 404 })
  if (doc.uploadedById !== access.userId && !canSeeAllBdOrders(access)) {
    return NextResponse.json({ error: "Only the uploader or a BD admin can delete this file." }, { status: 403 })
  }
  await prisma.bdCustomerDocument.delete({ where: { id: docId } })
  await deleteR2Object(doc.r2ObjectKey).catch(err => console.warn("R2 delete failed", err))
  await prisma.auditLog
    .create({ data: { userId: access.userId, userName: access.name || "BD", action: "BD_CUSTOMER_DOCUMENT_DELETED", details: `${doc.customer.legalName} · ${doc.fileName}` } })
    .catch(() => null)
  return NextResponse.json({ success: true })
}
