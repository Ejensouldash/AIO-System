import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { nextSequence } from "@/lib/sequence"
import { normalizeExtractedDocument, type ExtractedSalesDocument } from "@/lib/sales-ordering/types"
import { validateExtractedSalesDocument } from "@/lib/sales-ordering/validation"
import { notifyFinanceInvoiceRequired } from "@/lib/sales-ordering/finance-notify"
import { customerRequiresPaymentFirst } from "@/lib/sales-ordering/payment-terms"

export { customerRequiresPaymentFirst }

/** SO statuses in the finance gate, in order. */
export const SO_STATUS = {
  AWAITING_INVOICE: "AWAITING_INVOICE",
  AWAITING_PAYMENT: "AWAITING_PAYMENT",
  SUBMITTED_TO_WAREHOUSE: "SUBMITTED_TO_WAREHOUSE",
  FULFILLED: "FULFILLED",
} as const

/** A credit-check case counts as approved when Finance proceeded or the engine auto-approved it. */
export function isCreditCaseApproved(c: { status: string; finalDecision: string | null; recommendation: string | null }) {
  if (c.finalDecision) return c.finalDecision === "PROCEED" || c.finalDecision === "APPROVE_EXCEPTION"
  return c.status === "READY_FOR_SO" || c.recommendation === "APPROVE"
}

/** Allow up to RM1 short for bank charges / rounding when deciding an order is fully paid. */
const PAYMENT_TOLERANCE = 1

function optionalDate(value: string) {
  if (!value) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

type PromoteResult =
  | { ok: true; salesOrderId: string; internalSoNo: string; created: boolean }
  | { ok: false; code: "NOT_FOUND" | "NOT_APPROVED" | "CUSTOMER_REQUIRED" | "NO_ITEMS"; error: string }

/**
 * Turns an approved PO-SOA Check case into a Sales Order (status AWAITING_INVOICE)
 * and emails Finance. Idempotent: calling it again returns the existing SO.
 */
export async function promoteCaseToSalesOrder(
  caseId: string,
  actor: { userId: string; name: string | null },
  opts: { customerId?: string; notify?: boolean } = {},
): Promise<PromoteResult> {
  const creditCase = await prisma.creditCheckCase.findUnique({
    where: { id: caseId },
    include: { salesOrder: { select: { id: true, internalSoNo: true } } },
  })
  if (!creditCase) return { ok: false, code: "NOT_FOUND", error: "PO-SOA Check record not found." }
  if (creditCase.salesOrder) {
    return { ok: true, salesOrderId: creditCase.salesOrder.id, internalSoNo: creditCase.salesOrder.internalSoNo, created: false }
  }
  if (!isCreditCaseApproved(creditCase)) {
    return { ok: false, code: "NOT_APPROVED", error: "PO-SOA Check is not approved yet." }
  }

  // Prefer the SOD-reviewed intake document; fall back to the PO data read during the check.
  const intake = creditCase.intakeId
    ? await prisma.salesDocumentIntake.findUnique({ where: { id: creditCase.intakeId }, include: { salesOrder: true } })
    : await prisma.salesDocumentIntake.findFirst({ where: { r2ObjectKey: creditCase.poR2ObjectKey }, include: { salesOrder: true } })

  // Legacy: an SO was already created straight from the intake → just link it.
  if (intake?.salesOrder) {
    await prisma.salesOrder.update({ where: { id: intake.salesOrder.id }, data: { creditCheckCaseId: caseId } }).catch(() => undefined)
    return { ok: true, salesOrderId: intake.salesOrder.id, internalSoNo: intake.salesOrder.internalSoNo, created: false }
  }

  const document: ExtractedSalesDocument = normalizeExtractedDocument(intake?.extractedData ?? creditCase.poData)
  if (document.lines.length === 0) {
    return { ok: false, code: "NO_ITEMS", error: "No product line items found on the PO. Review the PO in PO Upload first." }
  }

  let customerId = opts.customerId || intake?.matchedCustomerId || null
  if (!customerId) {
    const validation = await validateExtractedSalesDocument(document)
    customerId = validation.customer?.id || null
  }
  if (!customerId) {
    return { ok: false, code: "CUSTOMER_REQUIRED", error: "Customer could not be matched. Select the customer to create the Sales Order." }
  }

  const customer = await prisma.customer.findUnique({ where: { id: customerId }, include: { addresses: true } })
  if (!customer) return { ok: false, code: "CUSTOMER_REQUIRED", error: "Customer not found." }

  const billing = customer.addresses.find(a => a.isDefaultBilling) || customer.addresses[0]
  const paymentRequired = customerRequiresPaymentFirst(customer)

  try {
    const order = await prisma.$transaction(async tx => {
      // Give legacy cases / intakes their running numbers if they predate the feature.
      if (!creditCase.caseNo) {
        await tx.creditCheckCase.update({ where: { id: caseId }, data: { caseNo: await nextSequence("PSC", tx) } })
      }
      if (intake && !intake.logNo) {
        await tx.salesDocumentIntake.update({ where: { id: intake.id }, data: { logNo: await nextSequence("POL", tx) } })
      }

      const internalSoNo = await nextSequence("SO", tx)
      const created = await tx.salesOrder.create({
        data: {
          internalSoNo,
          sourceDocumentId: intake?.id ?? null,
          creditCheckCaseId: caseId,
          customerId: customer.id,
          status: SO_STATUS.AWAITING_INVOICE,
          paymentRequired,
          paymentStatus: "UNPAID",
          documentType: document.documentType,
          customerDocumentNo: document.documentNumber || null,
          poNumber: document.poNumber || null,
          orderDate: optionalDate(document.documentDate),
          requestedDeliveryDate: optionalDate(document.requestedDeliveryDate),
          paymentTermsSnapshot: document.paymentTermsRaw || customer.creditTermsRaw || null,
          billingAddressSnapshot: { text: document.billingAddress || billing?.fullAddress || "" },
          deliveryAddressSnapshot: { text: document.deliveryAddress },
          deliveryContactSnapshot: document.deliveryContact || customer.pic || null,
          deliveryPhoneSnapshot: document.deliveryPhone || customer.phonePrimary || null,
          currency: document.currency || "MYR",
          subtotal: document.totals.subtotal,
          discountTotal: document.totals.discount,
          freightTotal: document.totals.freight,
          taxTotal: document.totals.tax,
          grandTotal: document.totals.grandTotal,
          orderRemarks: document.remarks || null,
          createdById: actor.userId,
          items: {
            create: [...document.lines, ...document.charges].map(item => ({
              sku: item.sku || null,
              itemCodeSnapshot: item.itemCode || null,
              barcodeSnapshot: item.barcode || null,
              descriptionSnapshot: item.description || "Unlabelled item",
              uom: item.uom || "CTN",
              qtyOrdered: item.quantity,
              unitPrice: item.unitPrice,
              discountAmount: item.discount,
              taxAmount: item.tax,
              lineTotal: item.amount,
              isServiceCharge: Boolean(item.isServiceCharge),
            })),
          },
        },
        select: { id: true, internalSoNo: true },
      })

      if (intake) {
        await tx.salesDocumentIntake.update({
          where: { id: intake.id },
          data: { status: "SO_CREATED", matchedCustomerId: customer.id },
        })
      }
      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          userName: actor.name || "Sales Ordering User",
          action: "SALES_ORDER_CREATED_FROM_CREDIT_CHECK",
          details: JSON.stringify({ creditCheckId: caseId, intakeId: intake?.id, salesOrderId: created.id, internalSoNo: created.internalSoNo, paymentRequired }),
        },
      })
      return created
    })

    if (opts.notify !== false) await notifyFinanceInvoiceRequired(order.id)
    return { ok: true, salesOrderId: order.id, internalSoNo: order.internalSoNo, created: true }
  } catch (error) {
    // A concurrent request already created it → return that one.
    if ((error as { code?: string })?.code === "P2002") {
      const existing = await prisma.salesOrder.findUnique({ where: { creditCheckCaseId: caseId }, select: { id: true, internalSoNo: true } })
      if (existing) return { ok: true, salesOrderId: existing.id, internalSoNo: existing.internalSoNo, created: false }
    }
    throw error
  }
}

/**
 * Recomputes invoice / payment state after an attachment changes and moves the SO
 * through AWAITING_INVOICE → AWAITING_PAYMENT → SUBMITTED_TO_WAREHOUSE.
 * Orders already at the warehouse or fulfilled only get their payment status refreshed.
 */
export async function recomputeSalesOrderFinance(tx: Prisma.TransactionClient, salesOrderId: string) {
  const order = await tx.salesOrder.findUniqueOrThrow({
    where: { id: salesOrderId },
    include: { attachments: { orderBy: { createdAt: "asc" } } },
  })

  const invoices = order.attachments.filter(a => a.kind === "INVOICE")
  const receipts = order.attachments.filter(a => a.kind === "RECEIPT")
  const paidTotal = receipts.reduce((sum, r) => sum + Number(r.amount || 0), 0)
  const grandTotal = Number(order.grandTotal || 0)
  const fullyPaid = receipts.length > 0 && paidTotal >= grandTotal - PAYMENT_TOLERANCE
  const paymentStatus = fullyPaid ? "PAID" : paidTotal > 0 ? "PARTIAL" : "UNPAID"
  const latestInvoice = invoices[invoices.length - 1]

  let status = order.status
  let submittedToWarehouseAt = order.submittedToWarehouseAt
  const inFinanceGate = status === SO_STATUS.AWAITING_INVOICE || status === SO_STATUS.AWAITING_PAYMENT
  if (inFinanceGate) {
    if (!latestInvoice) status = SO_STATUS.AWAITING_INVOICE
    else if (order.paymentRequired && !fullyPaid) status = SO_STATUS.AWAITING_PAYMENT
    else {
      status = SO_STATUS.SUBMITTED_TO_WAREHOUSE
      submittedToWarehouseAt = submittedToWarehouseAt || new Date()
    }
  }

  return tx.salesOrder.update({
    where: { id: salesOrderId },
    data: {
      status,
      submittedToWarehouseAt,
      paymentStatus,
      paidTotal,
      paidAt: fullyPaid ? order.paidAt || new Date() : null,
      invoiceNo: latestInvoice?.invoiceNo || null,
      invoicedAt: latestInvoice ? order.invoicedAt || latestInvoice.createdAt : null,
    },
  })
}
