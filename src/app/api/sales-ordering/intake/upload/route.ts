export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { canAccessSalesOrderingTab, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { createIntakeFromPdf } from "@/lib/sales-ordering/intake-service"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const access = await getSalesOrderingAccess()
  if (!access || !canAccessSalesOrderingTab(access, "intake")) {
    return NextResponse.json({ error: "AI Intake access required." }, { status: 403 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null
    if (!file) return NextResponse.json({ error: "No PDF file provided." }, { status: 400 })

    const result = await createIntakeFromPdf({ file, uploadedById: access.userId, source: "SOD" })
    if (!result.ok) {
      const { status, ...body } = result
      return NextResponse.json(body, { status })
    }
    return NextResponse.json({ intakeId: result.intakeId, objectKey: result.objectKey, logNo: result.logNo })
  } catch (error) {
    console.error("Sales intake direct upload error", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to upload document to storage." },
      { status: 500 }
    )
  }
}
