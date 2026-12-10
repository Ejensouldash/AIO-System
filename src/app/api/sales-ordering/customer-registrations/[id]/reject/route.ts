export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { canManageSalesOrderingCustomers, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { pick } = await getServerI18n()
    const access = await getSalesOrderingAccess()
    if (!access || !canManageSalesOrderingCustomers(access)) {
      return NextResponse.json({ error: pick("Unauthorized. Customer management permission required.", "Tidak dibenarkan. Kebenaran pengurusan pelanggan diperlukan.") }, { status: 403 })
    }

    const { id } = await params
    const registration = await prisma.customerRegistration.findUnique({
      where: { id }
    })

    if (!registration) {
      return NextResponse.json({ error: pick("Registration application not found.", "Permohonan pendaftaran tidak ditemui.") }, { status: 404 })
    }

    if (registration.status === "APPROVED") {
      return NextResponse.json({ error: pick("This application has already been approved and cannot be rejected.", "Permohonan ini telah diluluskan dan tidak boleh ditolak.") }, { status: 400 })
    }

    const body = await req.json().catch(() => ({}))
    const reason = body.reason ? String(body.reason).trim() : ""

    if (!reason) {
      return NextResponse.json({ error: pick("Rejection reason is REQUIRED.", "Sebab penolakan DIPERLUKAN.") }, { status: 400 })
    }

    const updated = await prisma.customerRegistration.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        reviewedAt: new Date(),
        reviewedById: access.userId,
      }
    })

    await prisma.auditLog.create({
      data: {
        userId: access.userId,
        userName: access.name || "BD User",
        action: "REJECT_CUSTOMER_REGISTRATION",
        details: `Rejected Customer Registration ${registration.registrationNo}. Reason: ${reason}`
      }
    })

    return NextResponse.json({
      success: true,
      message: pick("Registration application has been rejected.", "Permohonan pendaftaran telah ditolak."),
      registration: updated,
    })
  } catch (error) {
    console.error("Reject Customer Registration Error:", error)
    const { pick } = await getServerI18n()
    return NextResponse.json({ error: pick("Failed to reject application.", "Gagal menolak permohonan.") }, { status: 500 })
  }
}
