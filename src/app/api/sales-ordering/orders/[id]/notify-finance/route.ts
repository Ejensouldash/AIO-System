export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { getSalesOrderingAccess, canViewSalesOrders } from "@/lib/sales-ordering/access"
import { notifyFinanceInvoiceRequired } from "@/lib/sales-ordering/finance-notify"

export const runtime = "nodejs"

/** Re-send the "invoice required" email to Finance. */
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access || !canViewSalesOrders(access)) return NextResponse.json({ error: "Sales Orders access required." }, { status: 403 })
  const { id } = await context.params
  const result = await notifyFinanceInvoiceRequired(id)
  if (!result.success) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json(result)
}
