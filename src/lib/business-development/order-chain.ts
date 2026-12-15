import "server-only"

import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"

/** Where a PO currently sits in LOG → PSC → SO → Invoice → Payment → Warehouse → DO. */
export type BdStage =
  | "SUBMITTED"
  | "PO_SOA_CHECK"
  | "REJECTED"
  | "ON_HOLD"
  | "AWAITING_INVOICE"
  | "AWAITING_PAYMENT"
  | "AT_WAREHOUSE"
  | "DISPATCHED"
  | "DELIVERED"

export const BD_STAGES: BdStage[] = [
  "SUBMITTED",
  "PO_SOA_CHECK",
  "ON_HOLD",
  "REJECTED",
  "AWAITING_INVOICE",
  "AWAITING_PAYMENT",
  "AT_WAREHOUSE",
  "DISPATCHED",
  "DELIVERED",
]

export type BdOrderRow = {
  intakeId: string
  logNo: string | null
  fileName: string
  source: string
  submittedAt: string
  submittedBy: string | null
  submissionNote: string | null
  poNumber: string | null
  customerName: string | null
  caseId: string | null
  caseNo: string | null
  caseStatus: string | null
  salesOrderId: string | null
  soNo: string | null
  soStatus: string | null
  grandTotal: number | null
  invoiceNo: string | null
  paymentStatus: string | null
  paymentRequired: boolean | null
  deliveryOrders: { doNumber: string; status: string; date: string }[]
  openExpedite: { referenceNo: string; status: string } | null
  stage: BdStage
}

const chainInclude = {
  uploadedBy: { select: { name: true } },
  matchedCustomer: { select: { legalName: true } },
  creditCheckCase: { select: { id: true, caseNo: true, status: true, finalDecision: true, recommendation: true } },
  salesOrder: {
    select: {
      id: true,
      internalSoNo: true,
      status: true,
      grandTotal: true,
      invoiceNo: true,
      paymentStatus: true,
      paymentRequired: true,
      poNumber: true,
      customer: { select: { legalName: true } },
      deliveryOrders: { select: { doNumber: true, status: true, distributionDate: true }, orderBy: { createdAt: "asc" } },
      expediteRequests: {
        where: { status: { in: ["PENDING", "APPROVED", "QC_HOLD", "PAYMENT_HOLD"] } },
        select: { referenceNo: true, status: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  },
} satisfies Prisma.SalesDocumentIntakeInclude

type IntakeWithChain = Prisma.SalesDocumentIntakeGetPayload<{ include: typeof chainInclude }>

function stageOf(i: IntakeWithChain): BdStage {
  const so = i.salesOrder
  if (so) {
    const dos = so.deliveryOrders
    if (dos.some(d => d.status === "DELIVERED")) return "DELIVERED"
    if (dos.length > 0 || so.status === "FULFILLED") return "DISPATCHED"
    if (so.status === "SUBMITTED_TO_WAREHOUSE") return "AT_WAREHOUSE"
    if (so.status === "AWAITING_PAYMENT") return "AWAITING_PAYMENT"
    return "AWAITING_INVOICE"
  }
  const c = i.creditCheckCase
  if (c) {
    if (c.finalDecision === "REJECT" || c.status === "REJECTED") return "REJECTED"
    if (c.status === "ON_HOLD" || c.finalDecision === "HOLD") return "ON_HOLD"
    return "PO_SOA_CHECK"
  }
  if (i.status === "REJECTED") return "REJECTED"
  return "SUBMITTED"
}

function toRow(i: IntakeWithChain): BdOrderRow {
  const extracted = (i.extractedData && typeof i.extractedData === "object" ? i.extractedData : {}) as Record<string, unknown>
  const so = i.salesOrder
  const exp = so?.expediteRequests[0]
  return {
    intakeId: i.id,
    logNo: i.logNo,
    fileName: i.fileName,
    source: i.source,
    submittedAt: i.createdAt.toISOString(),
    submittedBy: i.uploadedBy?.name || null,
    submissionNote: i.submissionNote,
    poNumber: so?.poNumber || (typeof extracted.poNumber === "string" ? extracted.poNumber : null),
    customerName:
      so?.customer.legalName ||
      i.matchedCustomer?.legalName ||
      (typeof extracted.customerName === "string" ? extracted.customerName : null),
    caseId: i.creditCheckCase?.id || null,
    caseNo: i.creditCheckCase?.caseNo || null,
    caseStatus: i.creditCheckCase?.status || null,
    salesOrderId: so?.id || null,
    soNo: so?.internalSoNo || null,
    soStatus: so?.status || null,
    grandTotal: so ? Number(so.grandTotal) : null,
    invoiceNo: so?.invoiceNo || null,
    paymentStatus: so?.paymentStatus || null,
    paymentRequired: so ? so.paymentRequired : null,
    deliveryOrders: (so?.deliveryOrders || []).map(d => ({
      doNumber: d.doNumber,
      status: d.status,
      date: d.distributionDate.toISOString(),
    })),
    openExpedite: exp ? { referenceNo: exp.referenceNo, status: exp.status } : null,
    stage: stageOf(i),
  }
}

export async function getBdOrderChain(opts: {
  /** Limit to one submitter (BD staff see only their own POs). */
  userId?: string | null
  /** BD only (default) or every PO Upload record. */
  includeSod?: boolean
  search?: string | null
  take?: number
}) {
  const q = opts.search?.trim()
  const where: Prisma.SalesDocumentIntakeWhereInput = {
    ...(opts.includeSod ? {} : { source: "BD" }),
    ...(opts.userId ? { uploadedById: opts.userId } : {}),
    ...(q
      ? {
          OR: [
            { logNo: { contains: q, mode: "insensitive" } },
            { fileName: { contains: q, mode: "insensitive" } },
            { matchedCustomer: { legalName: { contains: q, mode: "insensitive" } } },
            { creditCheckCase: { caseNo: { contains: q, mode: "insensitive" } } },
            { salesOrder: { internalSoNo: { contains: q, mode: "insensitive" } } },
            { salesOrder: { poNumber: { contains: q, mode: "insensitive" } } },
            { salesOrder: { invoiceNo: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  }
  const intakes = await prisma.salesDocumentIntake.findMany({
    where,
    include: chainInclude,
    orderBy: { createdAt: "desc" },
    take: opts.take ?? 200,
  })
  return intakes.map(toRow)
}

export function countByStage(rows: BdOrderRow[]) {
  const counts = Object.fromEntries(BD_STAGES.map(s => [s, 0])) as Record<BdStage, number>
  for (const r of rows) counts[r.stage]++
  return counts
}
