export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canSubmitBdPo, getBdAccess } from "@/lib/business-development/access"
import { createIntakeFromPdf } from "@/lib/sales-ordering/intake-service"

export const runtime = "nodejs"
export const maxDuration = 60

/** BD "Submit PO": the PO enters the same PO Upload pipeline (LOG → PO-SOA Check → SO). */
export async function POST(request: Request) {
  const access = await getBdAccess()
  if (!access || !canSubmitBdPo(access)) {
    return NextResponse.json({ error: "BD PO submission access required." }, { status: 403 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const note = String(formData.get("note") || "").slice(0, 2000)
    if (!file) return NextResponse.json({ error: "No PDF file provided." }, { status: 400 })

    const result = await createIntakeFromPdf({ file, uploadedById: access.userId, source: "BD", submissionNote: note })
    if (!result.ok) {
      const { status, ...body } = result
      return NextResponse.json(body, { status })
    }

    await prisma.auditLog
      .create({
        data: {
          userId: access.userId,
          userName: access.name || "BD",
          action: "BD_PO_SUBMITTED",
          details: `${result.logNo} · ${file.name}${note ? ` · ${note}` : ""}`,
        },
      })
      .catch(() => null)

    return NextResponse.json({ intakeId: result.intakeId, logNo: result.logNo })
  } catch (error) {
    console.error("BD PO submit error", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to submit PO." }, { status: 500 })
  }
}
