"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  Receipt,
  ScanText,
  Trash2,
  Upload,
  Warehouse,
  X,
} from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

export type FinanceAttachment = {
  id: string
  kind: "INVOICE" | "RECEIPT" | string
  fileName: string
  mimeType: string
  invoiceNo: string | null
  invoiceDate: string | null
  amount: number | null
  paymentRef: string | null
  paymentDate: string | null
  payerName: string | null
  bankName: string | null
  paymentMethod: string | null
  uploadedByName: string | null
  createdAt: string
}

export type FinanceOrder = {
  id: string
  internalSoNo: string
  status: string
  paymentRequired: boolean
  paymentStatus: string
  paidTotal: number
  grandTotal: number
  currency: string
  financeNotifiedAt: string | null
  logNo: string | null
  intakeId: string | null
  caseNo: string | null
  creditCheckId: string | null
}

const money = (value: number, currency = "MYR") =>
  `${currency === "MYR" ? "RM" : currency} ${Number(value || 0).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const todayIso = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-cyan-500"
const labelClass = "mb-1 block text-xs font-bold text-slate-600"

/**
 * Invoice → Payment → Warehouse tracker with document list.
 * Finance users (canManageFinance) can attach the invoice and receipts; everyone else sees read-only documents.
 */
export function SalesOrderFinancePanel({
  order,
  attachments,
  canManageFinance,
  autoOpenInvoice = false,
  compact = false,
}: {
  order: FinanceOrder
  attachments: FinanceAttachment[]
  canManageFinance: boolean
  autoOpenInvoice?: boolean
  compact?: boolean
}) {
  const { pick, tStatus, formatDate, formatDateTime } = useI18n()
  const router = useRouter()
  const invoices = attachments.filter(a => a.kind === "INVOICE")
  const receipts = attachments.filter(a => a.kind === "RECEIPT")
  const hasInvoice = invoices.length > 0
  const isPaid = order.paymentStatus === "PAID"
  const released = order.status === "SUBMITTED_TO_WAREHOUSE" || order.status === "FULFILLED"
  const balance = Math.max(0, order.grandTotal - order.paidTotal)

  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)
  const autoOpened = useRef(false)

  useEffect(() => {
    if (autoOpened.current || !canManageFinance) return
    autoOpened.current = true
    if (autoOpenInvoice && !hasInvoice) setInvoiceOpen(true)
  }, [autoOpenInvoice, canManageFinance, hasInvoice])

  async function resendEmail() {
    setBusyId("email")
    setError("")
    setNotice("")
    try {
      const res = await fetch(`/api/sales-ordering/orders/${order.id}/notify-finance`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Email failed")
      setNotice(
        data.mocked
          ? pick("Email service is not configured yet (no Resend API key) — email was logged only.", "Perkhidmatan e-mel belum dikonfigurasi (tiada kunci API Resend) — e-mel hanya direkodkan.")
          : pick(`Email sent to ${data.recipients} finance recipient(s).`, `E-mel dihantar kepada ${data.recipients} penerima kewangan.`),
      )
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Email failed")
    } finally {
      setBusyId(null)
    }
  }

  async function removeAttachment(att: FinanceAttachment) {
    const label = att.kind === "INVOICE" ? att.invoiceNo || att.fileName : att.paymentRef || att.fileName
    if (!window.confirm(pick(`Remove ${label}?`, `Buang ${label}?`))) return
    setBusyId(att.id)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/orders/${order.id}/attachments/${att.id}`, { method: "DELETE" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Delete failed")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Delete failed")
    } finally {
      setBusyId(null)
    }
  }

  const steps = [
    {
      key: "invoice",
      icon: FileText,
      title: pick("Invoice (UBS)", "Invois (UBS)"),
      done: hasInvoice,
      detail: hasInvoice ? invoices.map(i => i.invoiceNo).join(", ") : pick("Waiting for Finance", "Menunggu Kewangan"),
    },
    {
      key: "payment",
      icon: Receipt,
      title: pick("Customer Payment", "Bayaran Pelanggan"),
      done: isPaid,
      optional: !order.paymentRequired && !isPaid,
      detail: isPaid
        ? `${pick("Paid", "Dibayar")} ${money(order.paidTotal, order.currency)}`
        : order.paymentRequired
          ? order.paidTotal > 0
            ? `${pick("Partial", "Separa")} ${money(order.paidTotal, order.currency)} · ${pick("balance", "baki")} ${money(balance, order.currency)}`
            : pick("Receipt required before dispatch (COD / cash)", "Resit diperlukan sebelum penghantaran (COD / tunai)")
          : pick("Credit term — receipt can be attached later", "Terma kredit — resit boleh dilampirkan kemudian"),
    },
    {
      key: "warehouse",
      icon: Warehouse,
      title: pick("Warehouse / DO", "Gudang / DO"),
      done: released,
      detail: released ? tStatus(order.status) : pick("Released after the steps above", "Dilepaskan selepas langkah di atas"),
    },
  ]

  return (
    <section className={`rounded-3xl border border-slate-200 bg-white shadow-sm ${compact ? "p-4" : "p-6"}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-950">{pick("Finance Documents", "Dokumen Kewangan")}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-black">
            {order.logNo && (
              order.intakeId ? (
                <Link href={`/forms/sales-ordering/intake/${order.intakeId}`} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 hover:bg-slate-200">{order.logNo}</Link>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{order.logNo}</span>
              )
            )}
            {order.caseNo && (
              order.creditCheckId ? (
                <Link href={`/forms/sales-ordering/credit-check/${order.creditCheckId}`} className="rounded-full bg-cyan-50 px-2 py-0.5 text-cyan-700 hover:bg-cyan-100">{order.caseNo}</Link>
              ) : (
                <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-cyan-700">{order.caseNo}</span>
              )
            )}
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{order.internalSoNo}</span>
          </div>
        </div>
        {canManageFinance && (
          <div className="flex flex-wrap gap-2">
            {!hasInvoice && (
              <button
                type="button"
                onClick={resendEmail}
                disabled={busyId === "email"}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                title={order.financeNotifiedAt ? `${pick("Last sent", "Terakhir dihantar")} ${formatDateTime(order.financeNotifiedAt)}` : undefined}
              >
                {busyId === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {pick("Resend email to Finance", "Hantar semula e-mel ke Kewangan")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setInvoiceOpen(true)}
              disabled={released}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-black text-white hover:bg-cyan-500 disabled:bg-slate-300"
            >
              <Upload className="h-4 w-4" /> {hasInvoice ? pick("Add invoice", "Tambah invois") : pick("Attach invoice", "Lampirkan invois")}
            </button>
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              disabled={!hasInvoice || isPaid}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-500 disabled:bg-slate-300"
            >
              <Receipt className="h-4 w-4" /> {pick("Attach receipt", "Lampirkan resit")}
            </button>
          </div>
        )}
      </div>

      {/* Progress tracker */}
      <ol className={`mt-5 grid gap-3 ${compact ? "grid-cols-1" : "md:grid-cols-3"}`}>
        {steps.map(step => {
          const Icon = step.icon
          return (
            <li
              key={step.key}
              className={`flex items-start gap-3 rounded-2xl border p-3 ${
                step.done ? "border-emerald-200 bg-emerald-50" : step.optional ? "border-slate-200 bg-slate-50" : "border-amber-200 bg-amber-50"
              }`}
            >
              {step.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className={`mt-0.5 h-5 w-5 shrink-0 ${step.optional ? "text-slate-300" : "text-amber-500"}`} />}
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                  <Icon className="h-3.5 w-3.5 text-slate-500" /> {step.title}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-600">{step.detail}</p>
              </div>
            </li>
          )
        })}
      </ol>

      {notice && <p className="mt-4 rounded-xl bg-cyan-50 p-3 text-xs font-bold text-cyan-800">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</p>}

      {/* Documents */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-100">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2">{pick("Document", "Dokumen")}</th>
              <th className="px-4 py-2">{pick("Reference", "Rujukan")}</th>
              <th className="px-4 py-2">{pick("Date", "Tarikh")}</th>
              <th className="px-4 py-2 text-right">{pick("Amount", "Jumlah")}</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-4 py-2.5 font-black text-slate-800">
                <span className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-cyan-600" /> {pick("Sales Order", "Pesanan Jualan")}</span>
              </td>
              <td className="px-4 py-2.5 font-mono">{order.internalSoNo}</td>
              <td className="px-4 py-2.5">-</td>
              <td className="px-4 py-2.5 text-right font-bold">{money(order.grandTotal, order.currency)}</td>
              <td className="px-4 py-2.5 text-right">
                <a href={`/api/sales-ordering/pdf/so/${order.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-black text-cyan-700 hover:underline">
                  {pick("View", "Lihat")} <ExternalLink className="h-3 w-3" />
                </a>
              </td>
            </tr>
            {attachments.map(att => {
              const isInvoice = att.kind === "INVOICE"
              const FileIcon = att.mimeType.startsWith("image/") ? ImageIcon : isInvoice ? FileText : Receipt
              const canDelete = canManageFinance && (!isInvoice || !released)
              return (
                <tr key={att.id}>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5 font-black text-slate-800">
                      <FileIcon className={`h-3.5 w-3.5 ${isInvoice ? "text-indigo-600" : "text-emerald-600"}`} />
                      {isInvoice ? pick("Invoice", "Invois") : pick("Payment Receipt", "Resit Bayaran")}
                    </span>
                    <p className="mt-0.5 max-w-[220px] truncate text-[10px] text-slate-400" title={att.fileName}>
                      {att.fileName}{att.uploadedByName ? ` · ${att.uploadedByName}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-mono font-bold">{isInvoice ? att.invoiceNo : att.paymentRef}</p>
                    {!isInvoice && (att.bankName || att.payerName || att.paymentMethod) && (
                      <p className="text-[10px] text-slate-500">{[att.paymentMethod, att.bankName, att.payerName].filter(Boolean).join(" · ")}</p>
                    )}
                  </td>
                  <td className="px-4 py-2.5">{formatDate(isInvoice ? att.invoiceDate || att.createdAt : att.paymentDate || att.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right font-bold">{att.amount != null ? money(att.amount, order.currency) : "-"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    <a href={`/api/sales-ordering/orders/${order.id}/attachments/${att.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-black text-cyan-700 hover:underline">
                      {pick("View", "Lihat")} <ExternalLink className="h-3 w-3" />
                    </a>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => removeAttachment(att)}
                        disabled={busyId === att.id}
                        className="ml-2 inline-flex rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        title={pick("Remove", "Buang")}
                      >
                        {busyId === att.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {attachments.length === 0 && (
          <p className="border-t border-slate-100 p-4 text-center text-xs text-slate-400">{pick("No invoice or receipt attached yet.", "Belum ada invois atau resit dilampirkan.")}</p>
        )}
      </div>

      {invoiceOpen && (
        <InvoiceModal
          order={order}
          onClose={() => setInvoiceOpen(false)}
          onSaved={() => {
            setInvoiceOpen(false)
            router.refresh()
            // Next step: prompt for the customer's payment receipt.
            if (!isPaid) setReceiptOpen(true)
          }}
        />
      )}
      {receiptOpen && (
        <ReceiptModal
          order={order}
          balance={balance}
          onClose={() => setReceiptOpen(false)}
          onSaved={() => {
            setReceiptOpen(false)
            router.refresh()
          }}
        />
      )}
    </section>
  )
}

function ModalShell({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 p-5">
          <div>
            <h3 className="text-base font-black text-slate-950">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

function InvoiceModal({ order, onClose, onSaved }: { order: FinanceOrder; onClose: () => void; onSaved: () => void }) {
  const { pick } = useI18n()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/orders/${order.id}/invoice`, { method: "POST", body: new FormData(e.currentTarget) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed")
      onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <ModalShell
      title={pick(`Attach invoice · ${order.internalSoNo}`, `Lampirkan invois · ${order.internalSoNo}`)}
      subtitle={pick("Upload the invoice created in UBS.", "Muat naik invois yang dicipta dalam UBS.")}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>{pick("Invoice file (PDF / image) *", "Fail invois (PDF / imej) *")}</label>
          <input name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp" className={inputClass} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>{pick("Invoice No. (UBS) *", "No. Invois (UBS) *")}</label>
            <input name="invoiceNo" required className={inputClass} placeholder="INV-..." />
          </div>
          <div>
            <label className={labelClass}>{pick("Invoice Date", "Tarikh Invois")}</label>
            <input name="invoiceDate" type="date" defaultValue={todayIso()} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>{pick("Invoice Amount", "Jumlah Invois")}</label>
            <input name="amount" type="number" step="0.01" min="0" defaultValue={order.grandTotal.toFixed(2)} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>{pick("Remarks", "Catatan")}</label>
            <textarea name="remarks" rows={2} className={inputClass} />
          </div>
        </div>
        {error && <p className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">
            {pick("Cancel", "Batal")}
          </button>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-black text-white hover:bg-cyan-500 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {pick("Save invoice", "Simpan invois")}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

type Pending = { key: string; fileName: string; mimeType: string; fileSize: number; fileHash: string }
type Draft = { paymentRef: string; paymentDate: string; amount: string; payerName: string; bankName: string; paymentMethod: string; remarks: string }

const METHODS = ["DUITNOW", "IBG", "IBFT", "JOMPAY", "FPX", "CHEQUE", "CASH", "CARD", "OTHER"]

function ReceiptModal({ order, balance, onClose, onSaved }: { order: FinanceOrder; balance: number; onClose: () => void; onSaved: () => void }) {
  const { pick } = useI18n()
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [readNote, setReadNote] = useState("")
  const [warnings, setWarnings] = useState<string[]>([])
  const [duplicateSo, setDuplicateSo] = useState<string | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [draft, setDraft] = useState<Draft>({ paymentRef: "", paymentDate: "", amount: "", payerName: "", bankName: "", paymentMethod: "OTHER", remarks: "" })

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setDraft(d => ({ ...d, [k]: e.target.value }))

  async function readFile(file: File) {
    setReading(true)
    setError("")
    setReadNote("")
    setWarnings([])
    setDuplicateSo(null)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await fetch(`/api/sales-ordering/orders/${order.id}/receipt/read`, { method: "POST", body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed")
      setPending(data.pending)
      setDuplicateSo(data.duplicateRefSo)
      if (data.details) {
        const d = data.details
        setDraft(prev => ({
          ...prev,
          paymentRef: d.paymentRef || "",
          paymentDate: d.paymentDate || "",
          amount: d.amount ? String(d.amount) : "",
          payerName: d.payerName || "",
          bankName: d.bankName || "",
          paymentMethod: d.paymentMethod || "OTHER",
        }))
        setWarnings(d.warnings || [])
        setReadNote(pick("Details were filled in from the receipt. Please check them before saving.", "Butiran telah diisi daripada resit. Sila semak sebelum menyimpan."))
      } else {
        setReadNote(data.readError || "")
      }
    } catch (cause) {
      setPending(null)
      setError(cause instanceof Error ? cause.message : "Upload failed")
    } finally {
      setReading(false)
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!pending) return
    setSaving(true)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/orders/${order.id}/receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingKey: pending.key, fileName: pending.fileName, mimeType: pending.mimeType, fileSize: pending.fileSize, fileHash: pending.fileHash, ...draft, amount: Number(draft.amount) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Save failed")
      onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const amountNum = Number(draft.amount)
  const amountMismatch = pending && draft.amount !== "" && Number.isFinite(amountNum) && Math.abs(amountNum - balance) > 1

  return (
    <ModalShell
      title={pick(`Attach payment receipt · ${order.internalSoNo}`, `Lampirkan resit bayaran · ${order.internalSoNo}`)}
      subtitle={
        order.paymentRequired
          ? pick(`COD / cash customer — receipt required before dispatch. Balance: ${money(balance, order.currency)}`, `Pelanggan COD / tunai — resit diperlukan sebelum penghantaran. Baki: ${money(balance, order.currency)}`)
          : pick("Credit-term customer — you can skip this and attach the receipt later.", "Pelanggan terma kredit — anda boleh langkau dan lampirkan resit kemudian.")
      }
      onClose={onClose}
    >
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className={labelClass}>{pick("Customer receipt / bank slip (PDF / image) *", "Resit pelanggan / slip bank (PDF / imej) *")}</label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            disabled={reading}
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) readFile(f)
            }}
            className={inputClass}
          />
          {reading && (
            <p className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-cyan-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {pick("Reading receipt details…", "Membaca butiran resit…")}
            </p>
          )}
          {readNote && !reading && (
            <p className="mt-2 inline-flex items-start gap-2 rounded-lg bg-cyan-50 p-2 text-xs font-semibold text-cyan-800">
              <ScanText className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {readNote}
            </p>
          )}
        </div>

        {pending && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>{pick("Payment Reference No. *", "No. Rujukan Bayaran *")}</label>
              <input value={draft.paymentRef} onChange={set("paymentRef")} required className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>{pick("Payment Date *", "Tarikh Bayaran *")}</label>
              <input type="date" value={draft.paymentDate} onChange={set("paymentDate")} required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{pick("Amount Paid *", "Jumlah Dibayar *")}</label>
              <input type="number" step="0.01" min="0" value={draft.amount} onChange={set("amount")} required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{pick("Payer Name", "Nama Pembayar")}</label>
              <input value={draft.payerName} onChange={set("payerName")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{pick("Bank", "Bank")}</label>
              <input value={draft.bankName} onChange={set("bankName")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{pick("Method", "Kaedah")}</label>
              <select value={draft.paymentMethod} onChange={set("paymentMethod")} className={inputClass}>
                {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>{pick("Remarks", "Catatan")}</label>
              <input value={draft.remarks} onChange={set("remarks")} className={inputClass} />
            </div>
          </div>
        )}

        {(duplicateSo || amountMismatch || warnings.length > 0) && (
          <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            {duplicateSo && (
              <p className="flex gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {pick(`This reference number is already used on ${duplicateSo}.`, `Nombor rujukan ini sudah digunakan pada ${duplicateSo}.`)}</p>
            )}
            {amountMismatch && (
              <p className="flex gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {pick(`Amount differs from the balance due (${money(balance, order.currency)}).`, `Jumlah berbeza daripada baki perlu dibayar (${money(balance, order.currency)}).`)}</p>
            )}
            {warnings.map(w => (
              <p key={w} className="flex gap-1.5"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {w}</p>
            ))}
          </div>
        )}

        {error && <p className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">
            {order.paymentRequired ? pick("Later", "Kemudian") : pick("Skip for now", "Langkau dahulu")}
          </button>
          <button type="submit" disabled={!pending || saving || reading} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white hover:bg-emerald-500 disabled:bg-slate-300">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />} {pick("Save receipt", "Simpan resit")}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}
