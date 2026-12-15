import { prisma } from "@/lib/prisma"
import { sendEmailNotification } from "@/lib/email"
import { SALES_ORDERING_FINANCE_MODULE } from "@/lib/sales-ordering/access"

export const FINANCE_EMAILS_SETTING = "SO_FINANCE_EMAILS"

/** Public base URL used for links inside emails. */
export function getAppBaseUrl() {
  const explicit = process.env.APP_URL || process.env.AUTH_URL || process.env.NEXTAUTH_URL
  if (explicit) return explicit.replace(/\/+$/, "")
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return "http://localhost:3000"
}

export function parseEmailList(raw: string | null | undefined) {
  return (raw || "")
    .split(/[\s,;]+/)
    .map(e => e.trim().toLowerCase())
    .filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
}

/** Users holding the finance module ∪ the extra list saved in Settings. */
export async function getFinanceRecipients() {
  const [users, setting] = await Promise.all([
    prisma.user.findMany({
      where: { modules: { has: SALES_ORDERING_FINANCE_MODULE } },
      select: { email: true },
    }),
    prisma.setting.findUnique({ where: { key: FINANCE_EMAILS_SETTING } }),
  ])
  const all = [...users.map(u => u.email.toLowerCase()), ...parseEmailList(setting?.value)]
  return [...new Set(all)]
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)

const money = (value: unknown, currency = "MYR") =>
  `${currency} ${Number(value || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * Emails Finance that a Sales Order is approved and needs its UBS invoice attached.
 * Never throws: failures are returned so the caller's workflow is not blocked.
 */
export async function notifyFinanceInvoiceRequired(salesOrderId: string) {
  try {
    const order = await prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: {
        customer: { select: { legalName: true, tradingName: true, customerCode: true } },
        sourceDocument: { select: { logNo: true } },
        creditCheckCase: { select: { caseNo: true } },
      },
    })
    if (!order) return { success: false as const, error: "Sales Order not found." }

    const recipients = await getFinanceRecipients()
    if (recipients.length === 0) {
      return { success: false as const, error: "No finance recipients configured (module SALES_ORDERING_FINANCE or Settings → Finance emails)." }
    }

    const link = `${getAppBaseUrl()}/forms/sales-ordering/orders/${order.id}?action=invoice`
    const customer = order.customer.tradingName || order.customer.legalName
    const paymentNote = order.paymentRequired
      ? "Cash / COD customer: payment receipt is required before the warehouse can dispatch."
      : "Credit-term customer: the order is released to the warehouse once the invoice is attached."

    const rows: [string, string][] = [
      ["Sales Order", order.internalSoNo],
      ["PO Upload LOG", order.sourceDocument?.logNo || "-"],
      ["PO-SOA Check", order.creditCheckCase?.caseNo || "-"],
      ["Customer", `${customer} (${order.customer.customerCode})`],
      ["Customer PO No.", order.poNumber || "-"],
      ["Grand Total", money(order.grandTotal, order.currency)],
      ["Payment Terms", order.paymentTermsSnapshot || "-"],
    ]

    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; max-width: 620px;">
        <h2 style="color: #0e7490; margin: 0 0 8px;">Invoice required: ${escapeHtml(order.internalSoNo)}</h2>
        <p style="margin: 0 0 16px;">Hi Finance Team,</p>
        <p style="margin: 0 0 16px;">The PO-SOA check for this order has been approved. Please create the invoice in UBS and attach it to the Sales Order.</p>
        <table style="border-collapse: collapse; width: 100%; font-size: 14px; margin-bottom: 16px;">
          ${rows
            .map(
              ([k, v]) =>
                `<tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; width: 40%; font-weight: bold;">${escapeHtml(k)}</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(v)}</td></tr>`,
            )
            .join("")}
        </table>
        <p style="margin: 0 0 20px; font-size: 13px; color: #475569;">${escapeHtml(paymentNote)}</p>
        <a href="${link}" style="display: inline-block; background: #0891b2; color: #fff; text-decoration: none; padding: 12px 22px; border-radius: 10px; font-weight: bold;">Open ${escapeHtml(order.internalSoNo)} &amp; attach invoice</a>
        <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">Or copy this link: ${escapeHtml(link)}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="font-size: 12px; color: #9ca3af;">AIO System Sales Ordering – Automated Notification</p>
      </div>
    `

    const result = await sendEmailNotification({
      to: recipients,
      subject: `[INVOICE REQUIRED] ${order.internalSoNo} – ${customer}`,
      html,
    })
    if (!result.success) return { success: false as const, error: String(result.error || "Email failed") }

    await prisma.salesOrder.update({ where: { id: order.id }, data: { financeNotifiedAt: new Date() } })
    return { success: true as const, recipients: recipients.length, mocked: Boolean((result as { mocked?: boolean }).mocked) }
  } catch (error) {
    console.error("notifyFinanceInvoiceRequired failed", error)
    return { success: false as const, error: error instanceof Error ? error.message : "Email failed" }
  }
}
