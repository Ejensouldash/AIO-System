"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import {
  BD_MODULES,
  canDecideBdExpedite,
  canRequestBdExpedite,
  canSeeAllBdOrders,
  getBdAccess,
} from "@/lib/business-development/access"
import { nextSequence } from "@/lib/sequence"
import { sendEmailNotification } from "@/lib/email"
import { getAppBaseUrl } from "@/lib/sales-ordering/finance-notify"

const OPEN = ["PENDING", "APPROVED", "QC_HOLD", "PAYMENT_HOLD"]
const DECISIONS = ["APPROVED", "QC_HOLD", "PAYMENT_HOLD"] as const

function revalidate() {
  revalidatePath("/business-development")
  revalidatePath("/business-development/expedite")
  revalidatePath("/business-development/tracking")
}

async function notifySod(referenceNo: string, soNo: string, customer: string, note: string, neededBy: Date | null) {
  try {
    const users = await prisma.user.findMany({
      where: { modules: { has: BD_MODULES.expediteSod } },
      select: { email: true },
    })
    const to = users.map(u => u.email).filter(Boolean) as string[]
    if (to.length === 0) return
    const link = `${getAppBaseUrl()}/business-development/expedite`
    await sendEmailNotification({
      to,
      subject: `[Expedite] ${referenceNo} · ${soNo} · ${customer}`,
      html: `<p>A BD expedite request needs a decision.</p>
<table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
<tr><td><b>Reference</b></td><td>${referenceNo}</td></tr>
<tr><td><b>Sales Order</b></td><td>${soNo}</td></tr>
<tr><td><b>Customer</b></td><td>${customer}</td></tr>
<tr><td><b>Needed by</b></td><td>${neededBy ? neededBy.toISOString().slice(0, 10) : "-"}</td></tr>
<tr><td><b>Reason</b></td><td>${note.replace(/</g, "&lt;")}</td></tr>
</table>
<p><a href="${link}">Open Expedite Delivery</a></p>`,
    })
  } catch (err) {
    console.error("Expedite notification failed", err)
  }
}

export async function createExpediteRequest(input: { salesOrderId: string; neededBy?: string | null; urgencyNote: string }) {
  const { pick } = await getServerI18n()
  const access = await getBdAccess()
  if (!access || !canRequestBdExpedite(access)) return { success: false, error: pick("Access denied.", "Akses ditolak.") }

  const note = (input.urgencyNote || "").trim()
  if (note.length < 5) return { success: false, error: pick("Please explain why this order is urgent.", "Sila nyatakan mengapa pesanan ini segera.") }

  const so = await prisma.salesOrder.findUnique({
    where: { id: input.salesOrderId },
    select: {
      id: true,
      internalSoNo: true,
      status: true,
      customer: { select: { legalName: true } },
      sourceDocument: { select: { uploadedById: true } },
      expediteRequests: { where: { status: { in: OPEN } }, select: { referenceNo: true } },
    },
  })
  if (!so) return { success: false, error: pick("Sales Order not found.", "Pesanan Jualan tidak ditemui.") }
  if (!canSeeAllBdOrders(access) && so.sourceDocument?.uploadedById !== access.userId) {
    return { success: false, error: pick("You can only expedite POs you submitted.", "Anda hanya boleh mempercepat PO yang anda hantar.") }
  }
  if (so.status === "FULFILLED") return { success: false, error: pick("This order has already been dispatched.", "Pesanan ini telah dihantar.") }
  if (so.expediteRequests.length > 0) {
    return { success: false, error: pick(`An expedite request is already open (${so.expediteRequests[0].referenceNo}).`, `Permohonan percepatan sudah dibuka (${so.expediteRequests[0].referenceNo}).`) }
  }

  const neededBy = input.neededBy ? new Date(`${input.neededBy}T00:00:00+08:00`) : null
  const created = await prisma.$transaction(async tx => {
    const referenceNo = await nextSequence("EXP", tx)
    return tx.bdExpediteRequest.create({
      data: { referenceNo, salesOrderId: so.id, neededBy, urgencyNote: note, requestedById: access.userId },
      select: { id: true, referenceNo: true },
    })
  })
  await prisma.auditLog
    .create({ data: { userId: access.userId, userName: access.name || "BD", action: "BD_EXPEDITE_REQUESTED", details: `${created.referenceNo} · ${so.internalSoNo}` } })
    .catch(() => null)

  await notifySod(created.referenceNo, so.internalSoNo, so.customer.legalName, note, neededBy)
  revalidate()
  return { success: true, referenceNo: created.referenceNo }
}

export async function decideExpediteRequest(id: string, decision: string, note?: string) {
  const { pick } = await getServerI18n()
  const access = await getBdAccess()
  if (!access || !canDecideBdExpedite(access)) return { success: false, error: pick("Only SOD can decide expedite requests.", "Hanya SOD boleh memutuskan permohonan percepatan.") }
  if (!DECISIONS.includes(decision as (typeof DECISIONS)[number])) return { success: false, error: pick("Invalid decision.", "Keputusan tidak sah.") }

  const req = await prisma.bdExpediteRequest.findUnique({ where: { id }, select: { status: true, referenceNo: true } })
  if (!req || req.status === "CANCELLED") return { success: false, error: pick("Request not found or cancelled.", "Permohonan tidak ditemui atau dibatalkan.") }

  await prisma.bdExpediteRequest.update({
    where: { id },
    data: { status: decision, decisionNote: note?.trim() || null, decidedById: access.userId, decidedAt: new Date() },
  })
  await prisma.auditLog
    .create({ data: { userId: access.userId, userName: access.name || "SOD", action: "BD_EXPEDITE_DECIDED", details: `${req.referenceNo} → ${decision}` } })
    .catch(() => null)
  revalidate()
  return { success: true }
}

export async function cancelExpediteRequest(id: string) {
  const { pick } = await getServerI18n()
  const access = await getBdAccess()
  if (!access) return { success: false, error: pick("Access denied.", "Akses ditolak.") }
  const req = await prisma.bdExpediteRequest.findUnique({ where: { id }, select: { status: true, requestedById: true, referenceNo: true } })
  if (!req) return { success: false, error: pick("Request not found.", "Permohonan tidak ditemui.") }
  if (req.requestedById !== access.userId && !canSeeAllBdOrders(access)) return { success: false, error: pick("Access denied.", "Akses ditolak.") }
  if (req.status !== "PENDING") return { success: false, error: pick("Only pending requests can be cancelled.", "Hanya permohonan yang menunggu boleh dibatalkan.") }

  await prisma.bdExpediteRequest.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date() } })
  await prisma.auditLog
    .create({ data: { userId: access.userId, userName: access.name || "BD", action: "BD_EXPEDITE_CANCELLED", details: req.referenceNo } })
    .catch(() => null)
  revalidate()
  return { success: true }
}
