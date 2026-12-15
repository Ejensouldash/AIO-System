export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canManageSalesOrderingDocuments, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { sendEmailNotification, generateCreditCheckRejectedEmail } from "@/lib/email"
import { getServerI18n } from "@/lib/i18n/server"
import { promoteCaseToSalesOrder } from "@/lib/sales-ordering/so-service"

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { pick } = await getServerI18n()
    const access = await getSalesOrderingAccess()
    if (!access || !canManageSalesOrderingDocuments(access)) {
      return NextResponse.json({ error: pick("Finance / Reviewer access required.", "Akses Kewangan / Penyemak diperlukan.") }, { status: 403 })
    }

    const { id } = await context.params
    const current = await prisma.creditCheckCase.findUnique({ where: { id } })
    if (!current) {
      return NextResponse.json({ error: pick("Credit check record not found.", "Rekod semakan kredit tidak ditemui.") }, { status: 404 })
    }

    const body = (await request.json().catch(() => ({}))) as {
      decision?: string
      customerId?: string
      justification?: string
      financeRemarks?: string
      financeEvidenceUrl?: string
      financeEvidenceName?: string
    }

    const decision = body.decision
    const remarks = (body.financeRemarks || body.justification || "").trim()

    if (!decision || !["PROCEED", "REJECT", "APPROVE_EXCEPTION"].includes(decision)) {
      return NextResponse.json({ error: pick("Invalid decision. Options: PROCEED, REJECT, or APPROVE_EXCEPTION.", "Keputusan tidak sah. Pilihan: PROCEED, REJECT, atau APPROVE_EXCEPTION.") }, { status: 400 })
    }

    if (!remarks) {
      return NextResponse.json({ error: pick("Finance remarks / justification is REQUIRED.", "Ulasan / justifikasi Kewangan DIPERLUKAN.") }, { status: 400 })
    }

    const newStatus = decision === "PROCEED" ? "PROCEED" : decision === "REJECT" ? "REJECTED" : "DECIDED"

    const updated = await prisma.creditCheckCase.update({
      where: { id },
      data: {
        status: newStatus,
        finalDecision: decision,
        justification: remarks,
        financeRemarks: remarks,
        financeEvidenceUrl: body.financeEvidenceUrl || null,
        financeEvidenceName: body.financeEvidenceName || null,
        decidedById: access.userId,
        decidedAt: new Date(),
      }
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: access.userId,
        userName: access.name || "Finance User",
        action: "FINANCE_CREDIT_DECISION",
        details: `Finance Credit Decision for Case ${id}: ${decision}. Remarks: ${remarks}`
      }
    })

    // Output 1: Email notification to BD when REJECTED
    if (decision === "REJECT") {
      try {
        const poData = (current.poData as any) || {}
        const poNumber = poData.poNumber || current.poFileName || id
        const customerName = poData.customerName || "Customer"

        // Find BD team users
        const bdUsers = await prisma.user.findMany({
          where: {
            OR: [
              { role: "SUPERADMIN" },
              { role: "SUPERVISOR" },
              { modules: { has: "SALES_ORDERING" } }
            ]
          },
          select: { email: true, name: true }
        })

        const recipientEmails = bdUsers.map(u => u.email).filter(Boolean)
        if (recipientEmails.length > 0) {
          const emailHtml = generateCreditCheckRejectedEmail(
            "Team BD",
            poNumber,
            customerName,
            remarks
          )
          await sendEmailNotification({
            to: recipientEmails[0],
            subject: `[CREDIT REJECTED] PO ${poNumber} - Credit Check Rejected`,
            html: emailHtml
          })
        }
      } catch (emailErr) {
        console.warn("Failed to dispatch BD notification email:", emailErr)
      }
    }

    // Approved → create the Sales Order automatically and email Finance for the invoice.
    let salesOrder: Awaited<ReturnType<typeof promoteCaseToSalesOrder>> | null = null
    if (decision === "PROCEED" || decision === "APPROVE_EXCEPTION") {
      salesOrder = await promoteCaseToSalesOrder(id, { userId: access.userId, name: access.name }, { customerId: body.customerId }).catch(error => {
        console.error("SO creation after PO-SOA decision failed", { id, error })
        return { ok: false as const, code: "NOT_FOUND" as const, error: error instanceof Error ? error.message : "Failed to create Sales Order." }
      })
    }

    return NextResponse.json({
      success: true,
      message: pick(`Finance decision (${decision}) successfully saved.`, `Keputusan kewangan (${decision}) berjaya disimpan.`),
      item: updated,
      salesOrder,
    })
  } catch (error) {
    console.error("Credit Check Decision Error:", error)
    const { pick } = await getServerI18n()
    return NextResponse.json({ error: pick("Failed to save finance decision.", "Gagal menyimpan keputusan kewangan.") }, { status: 500 })
  }
}
