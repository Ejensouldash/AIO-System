export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { canAccessSalesOrderingTab, canManageSalesOrderingDocuments, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { promoteCaseToSalesOrder } from "@/lib/sales-ordering/so-service"

export const runtime = "nodejs"

/** Manual retry / customer selection for turning an approved PO-SOA Check into a Sales Order. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access || !canAccessSalesOrderingTab(access, "creditCheck") || !canManageSalesOrderingDocuments(access)) {
    return NextResponse.json({ error: "PO-SOA Check reviewer access required." }, { status: 403 })
  }
  const { id } = await context.params
  const body = (await request.json().catch(() => ({}))) as { customerId?: string }

  try {
    const result = await promoteCaseToSalesOrder(id, { userId: access.userId, name: access.name }, { customerId: body.customerId?.trim() || undefined })
    if (!result.ok) return NextResponse.json({ error: result.error, code: result.code }, { status: result.code === "NOT_FOUND" ? 404 : 400 })
    return NextResponse.json({ success: true, salesOrder: result })
  } catch (error) {
    console.error("Create SO from credit check failed", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create Sales Order." }, { status: 500 })
  }
}
