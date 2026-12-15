export const dynamic = "force-dynamic";

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canAccessSalesOrderingTab, getSalesOrderingAccess } from "@/lib/sales-ordering/access"

export const runtime = "nodejs"

/**
 * Retired: Sales Orders are no longer created straight from PO Upload.
 * They are created automatically once the PO passes PO-SOA Check
 * (see lib/sales-ordering/so-service.ts → promoteCaseToSalesOrder).
 */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access || !canAccessSalesOrderingTab(access, "intake")) {
    return NextResponse.json({ error: "PO Upload access required." }, { status: 403 })
  }
  const { id } = await context.params
  const linkedCase = await prisma.creditCheckCase.findFirst({ where: { intakeId: id }, select: { id: true } })
  return NextResponse.json(
    {
      error: "Sales Orders are created automatically once the PO passes PO-SOA Check. Use \"Approve & Send to PO-SOA Check\".",
      creditCheckId: linkedCase?.id || null,
    },
    { status: 409 },
  )
}
