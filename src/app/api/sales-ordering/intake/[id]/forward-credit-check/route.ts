export const dynamic = "force-dynamic";

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canAccessSalesOrderingTab, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { nextSequence } from "@/lib/sequence"

export const runtime = "nodejs"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await getSalesOrderingAccess()
  if (!access || !canAccessSalesOrderingTab(access, "intake")) {
    return NextResponse.json({ error: "AI Intake access required." }, { status: 403 })
  }

  try {
    const { id } = await params
    const intake = await prisma.salesDocumentIntake.findUnique({
      where: { id },
      include: { matchedCustomer: true },
    })

    if (!intake) {
      return NextResponse.json({ error: "Intake document not found." }, { status: 404 })
    }

    const poData = (intake.extractedData as any) || {}
    const dummySoaKey = `pending-soa/${intake.id}-${Date.now()}.pdf`

    // Guard: the same customer PO must not go through PO-SOA Check twice.
    const poNumber = typeof poData.poNumber === "string" ? poData.poNumber.trim() : ""
    if (poNumber && intake.matchedCustomerId) {
      const samePo = await prisma.salesDocumentIntake.findFirst({
        where: {
          id: { not: id },
          matchedCustomerId: intake.matchedCustomerId,
          extractedData: { path: ["poNumber"], equals: poNumber },
          OR: [{ creditCheckCase: { isNot: null } }, { salesOrder: { isNot: null } }],
        },
        select: { logNo: true, fileName: true },
      })
      if (samePo) {
        return NextResponse.json(
          { error: `PO ${poNumber} for this customer was already submitted as ${samePo.logNo || samePo.fileName}.` },
          { status: 409 },
        )
      }
    }

    const creditCase = await prisma.$transaction(async tx => {
      // Find or create CreditCheckCase (linked by intakeId; legacy rows by PO object key)
      const existing = await tx.creditCheckCase.findFirst({
        where: { OR: [{ intakeId: intake.id }, { poR2ObjectKey: intake.r2ObjectKey }] },
      })

      const saved = existing
        ? await tx.creditCheckCase.update({
            where: { id: existing.id },
            data: {
              status: "PENDING_SOA",
              poData,
              intakeId: intake.id,
              caseNo: existing.caseNo || (await nextSequence("PSC", tx)),
            },
          })
        : await tx.creditCheckCase.create({
            data: {
              caseNo: await nextSequence("PSC", tx),
              intakeId: intake.id,
              poFileName: intake.fileName,
              poR2ObjectKey: intake.r2ObjectKey,
              soaFileName: "SOA Pending Upload",
              soaR2ObjectKey: dummySoaKey,
              status: "PENDING_SOA",
              poData,
              uploadedById: access.userId,
            },
          })

      await tx.salesDocumentIntake.update({
        where: { id },
        data: {
          status: "APPROVED_INTAKE",
          logNo: intake.logNo || (await nextSequence("POL", tx)),
          reviewedById: access.userId,
          reviewedAt: new Date(),
        },
      })
      return saved
    })

    return NextResponse.json({
      success: true,
      creditCheckId: creditCase.id,
      caseNo: creditCase.caseNo,
      message: `PO successfully forwarded to PO-SOA Check (${creditCase.caseNo}).`,
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process PO-SOA forwarding." },
      { status: 500 },
    )
  }
}
