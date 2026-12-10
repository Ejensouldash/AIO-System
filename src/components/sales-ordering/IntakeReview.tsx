"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Loader2, Plus, RefreshCw, Save, Search, Sparkles, Trash2 } from "lucide-react"
import type { ExtractedSalesDocument, ExtractedSalesLine, SalesValidationIssue } from "@/lib/sales-ordering/types"
import { normalizeExtractedDocument } from "@/lib/sales-ordering/types"
import { useI18n } from "@/components/i18n/I18nProvider"

function getDriveEmbedUrl(url: string): string {
  if (!url) return ""
  if (url.includes("drive.google.com/file/d/")) {
    return url.replace(/\/view(\?.*)?$/, "/preview").replace(/\/edit(\?.*)?$/, "/preview")
  }
  return url
}

type CustomerOption = {
  id: string
  customerCode: string
  sageCustomerId: string | null
  legalName: string
  tradingName: string | null
  creditTermsRaw: string | null
  zone: string | null
}

const emptyLine = (): ExtractedSalesLine => ({ barcode: "", itemCode: "", sku: "", description: "", quantity: 0, uom: "CTN", unitPrice: 0, discount: 0, tax: 0, amount: 0 })

export function IntakeReview({
  intakeId,
  initialDocument,
  initialCustomer,
  issues,
  canManageDocuments,
  canCreateSalesOrder,
}: {
  intakeId: string
  initialDocument: ExtractedSalesDocument
  initialCustomer: CustomerOption | null
  issues: SalesValidationIssue[]
  canManageDocuments: boolean
  canCreateSalesOrder: boolean
}) {
  const router = useRouter()
  const { pick } = useI18n()
  const [document, setDocument] = useState(initialDocument)
  const [customer, setCustomer] = useState<CustomerOption | null>(initialCustomer)
  const [query, setQuery] = useState(initialCustomer ? `${initialCustomer.customerCode} - ${initialCustomer.legalName}` : "")
  const [results, setResults] = useState<CustomerOption[]>([])
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (customer && query === `${customer.customerCode} - ${customer.legalName}`) return
    if (query.trim().length < 2) return
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const response = await fetch(`/api/sales-ordering/customers?q=${encodeURIComponent(query)}`)
        const data = await response.json()
        setResults(response.ok ? data.customers : [])
      } finally { setSearching(false) }
    }, 250)
    return () => clearTimeout(timer)
  }, [query, customer])

  function setField<K extends keyof ExtractedSalesDocument>(key: K, value: ExtractedSalesDocument[K]) {
    setDocument(previous => ({ ...previous, [key]: value }))
  }

  async function reprocessAi() {
    setBusy(true)
    setError("")
    try {
      const response = await fetch(`/api/sales-ordering/intake/${intakeId}/process`, { method: "POST" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("AI reprocessing failed.", "Pemprosesan semula AI gagal."))
      if (result.intake?.extractedData) {
        const normalized = normalizeExtractedDocument(result.intake.extractedData)
        setDocument(normalized)
        if (result.intake.matchedCustomer) {
          setCustomer(result.intake.matchedCustomer)
          setQuery(`${result.intake.matchedCustomer.customerCode} - ${result.intake.matchedCustomer.legalName}`)
        }
      }
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("AI reprocessing failed.", "Pemprosesan semula AI gagal."))
    } finally {
      setBusy(false)
    }
  }

  function updateLine(index: number, key: keyof ExtractedSalesLine, value: string | number | boolean) {
    setDocument(previous => {
      const lines = previous.lines.map((line, current) => {
        if (current !== index) return line
        const updated = { ...line, [key]: value }

        if (["quantity", "unitPrice", "discount", "tax", "amount"].includes(key as string)) {
          const qty = Number(updated.quantity) || 0
          const price = Number(updated.unitPrice) || 0
          const disc = Number(updated.discount) || 0
          const tax = Number(updated.tax) || 0

          if (key !== "amount") {
            updated.amount = Math.max(0, Math.round(((qty * price) - disc + tax) * 100) / 100)
          }
        }
        return updated
      })

      const newSubtotal = lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0)
      const freight = Number(previous.totals.freight) || 0
      const totalTax = Number(previous.totals.tax) || 0
      const totalDisc = Number(previous.totals.discount) || 0
      const newGrandTotal = Math.max(0, Math.round((newSubtotal + freight + totalTax - totalDisc) * 100) / 100)

      return {
        ...previous,
        lines,
        totals: {
          ...previous.totals,
          subtotal: Math.round(newSubtotal * 100) / 100,
          grandTotal: newGrandTotal
        }
      }
    })
  }

  function removeLine(index: number) {
    setDocument(previous => {
      const lines = previous.lines.filter((_, current) => current !== index)
      const newSubtotal = lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0)
      const freight = Number(previous.totals.freight) || 0
      const totalTax = Number(previous.totals.tax) || 0
      const totalDisc = Number(previous.totals.discount) || 0
      const newGrandTotal = Math.max(0, Math.round((newSubtotal + freight + totalTax - totalDisc) * 100) / 100)

      return {
        ...previous,
        lines,
        totals: {
          ...previous.totals,
          subtotal: Math.round(newSubtotal * 100) / 100,
          grandTotal: newGrandTotal
        }
      }
    })
  }

  function updateTotal(key: keyof ExtractedSalesDocument["totals"], value: number) {
    setDocument(previous => {
      const totals = { ...previous.totals, [key]: value }
      const subtotal = Number(totals.subtotal) || 0
      const freight = Number(totals.freight) || 0
      const tax = Number(totals.tax) || 0
      const discount = Number(totals.discount) || 0
      totals.grandTotal = Math.max(0, Math.round((subtotal + freight + tax - discount) * 100) / 100)

      return {
        ...previous,
        totals
      }
    })
  }

  async function createSalesOrder() {
    if (!customer) { setError(pick("Select a customer from Customer Master first.", "Pilih pelanggan daripada Induk Pelanggan terlebih dahulu.")); return }
    setBusy(true)
    setError("")
    try {
      const response = await fetch(`/api/sales-ordering/intake/${intakeId}/create-so`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: customer.id, document }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("Create SO failed.", "Gagal mencipta SO."))
      router.push(`/forms/sales-ordering/orders/${result.salesOrder.id}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Create SO failed.", "Gagal mencipta SO."))
    } finally { setBusy(false) }
  }

  async function saveReview() {
    setBusy(true)
    setError("")
    try {
      const response = await fetch(`/api/sales-ordering/intake/${intakeId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerId: customer?.id, document }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("Failed to save review.", "Gagal menyimpan semakan."))
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to save review.", "Gagal menyimpan semakan."))
    } finally { setBusy(false) }
  }

  async function deleteDocument() {
    if (!window.confirm(pick(
      "Delete this document? The R2 PDF and intake record will be deleted. Documents that already have a Sales Order cannot be deleted.",
      "Padam dokumen ini? PDF R2 dan rekod kemasukan akan dipadam. Dokumen yang sudah mempunyai Pesanan Jualan (SO) tidak boleh dipadam."
    ))) return
    setBusy(true)
    setError("")
    try {
      const response = await fetch(`/api/sales-ordering/intake/${intakeId}`, { method: "DELETE" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("Failed to delete document.", "Gagal memadam dokumen."))
      router.push("/forms/sales-ordering/intake")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to delete document.", "Gagal memadam dokumen."))
    } finally { setBusy(false) }
  }

  async function forwardToCreditCheck() {
    setBusy(true)
    setError("")
    try {
      const saveRes = await fetch(`/api/sales-ordering/intake/${intakeId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerId: customer?.id, document }) })
      if (!saveRes.ok) {
        const saveErr = await saveRes.json()
        throw new Error(saveErr.error || pick("Failed to save review before forwarding.", "Gagal menyimpan semakan sebelum dimajukan."))
      }
      const response = await fetch(`/api/sales-ordering/intake/${intakeId}/forward-credit-check`, { method: "POST" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("Failed to send to PO-SOA Check.", "Gagal dihantar ke Semakan PO-SOA."))
      router.push(`/forms/sales-ordering/credit-check?highlight=${result.creditCheckId}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to send to PO-SOA Check.", "Gagal dihantar ke Semakan PO-SOA."))
    } finally { setBusy(false) }
  }

  async function approveEInvoice() {
    setBusy(true)
    setError("")
    try {
      // Save current document state first to preserve any added items or edits
      await fetch(`/api/sales-ordering/intake/${intakeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: customer?.id, document }),
      })

      const response = await fetch(`/api/sales-ordering/e-invoice/${intakeId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: customer?.id, document }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || pick("Failed to approve E-Invoice.", "Gagal meluluskan E-Invoice."))
      router.push("/forms/sales-ordering/documents")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to approve E-Invoice.", "Gagal meluluskan E-Invoice."))
    } finally {
      setBusy(false)
    }
  }

  const totalLabels: Record<keyof ExtractedSalesDocument["totals"], string> = {
    subtotal: pick("subtotal", "subjumlah"),
    discount: pick("discount", "diskaun"),
    freight: pick("freight", "pengangkutan"),
    tax: pick("tax", "cukai"),
    grandTotal: pick("grandTotal", "jumlah besar"),
  }

  const inputClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"

  return <div className="space-y-6">
    {issues.length > 0 && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="flex items-center gap-2 font-black text-amber-900"><AlertTriangle className="h-5 w-5" /> {pick("Items requiring review (Required to complete/correct)", "Perkara memerlukan semakan (Wajib dilengkapkan/dibetulkan)")}</div><ul className="mt-3 space-y-1 text-sm font-semibold text-amber-800">{issues.map((issue, index) => <li key={`${issue.code}-${index}`}>• {issue.message}</li>)}</ul></section>}

    {/* Empty State / Old Version Re-run Banner */}
    {document.documentType !== "E_INVOICE_CORPORATE" && document.lines.length === 0 && document.totals.grandTotal === 0 && (
      <section className="rounded-3xl border-2 border-amber-300 bg-amber-50/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5 text-amber-950">
          <Sparkles className="h-8 w-8 text-amber-600 shrink-0" />
          <div>
            <h4 className="text-sm font-black text-amber-950">{pick("Document Not Fully Extracted / Using Older Version", "Dokumen Tidak Diekstrak Sepenuhnya / Menggunakan Versi Lama")}</h4>
            <p className="text-xs text-amber-800 font-semibold mt-0.5">
              {pick("This document contains a Multi-PO file. Click the button to reprocess the PDF file with the Multi-PO AI Engine.", "Dokumen ini mengandungi fail Pelbagai PO. Klik butang untuk memproses semula fail PDF dengan Enjin AI Pelbagai PO.")}
            </p>
          </div>
        </div>
        {canManageDocuments && (
          <button
            type="button"
            disabled={busy}
            onClick={reprocessAi}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-xs font-black text-white hover:bg-amber-700 transition shadow-md disabled:opacity-50 shrink-0"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            ⚡ {pick("Reprocess with AI", "Proses Semula dengan AI")}
          </button>
        )}
      </section>
    )}

    {!canManageDocuments && <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-600">{pick("Read-only review. Request admin for", "Semakan baca sahaja. Minta pentadbir untuk kebenaran")} <span className="font-black">{pick("Edit / Delete Documents", "Sunting / Padam Dokumen")}</span> {pick("permission to correct or approve document data.", "untuk membetulkan atau meluluskan data dokumen.")}</section>}
    <fieldset disabled={!canManageDocuments} className="contents disabled:opacity-70">

    {/* E-Invoice Corporate / Direct Delivery Banner */}
    {Boolean(document.documentType === "E_INVOICE_CORPORATE" || (document as any).icNumber) && (
      <section className="rounded-3xl border-2 border-purple-300 bg-gradient-to-br from-purple-50/90 to-indigo-50/90 p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-200/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-purple-600 px-3 py-1 text-xs font-black text-white">
              {pick("E-Invoice Corporate / Direct Delivery", "E-Invoice Korporat / Penghantaran Terus")}
            </span>
            <h3 className="font-black text-slate-950 text-base">{pick("E-Invoice Customer Identification", "Pengenalan Pelanggan E-Invoice")}</h3>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/api/sales-ordering/pdf/e-invoice/${intakeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-black text-white hover:bg-purple-700 transition shadow-sm"
            >
              <FileText className="h-4 w-4" />
              <span>{pick("View E-Invoice PDF", "Lihat PDF E-Invoice")}</span>
            </a>
            <span className="rounded-full bg-blue-100 text-blue-800 border border-blue-200 px-3 py-1 text-xs font-black">
              {(document as any).deliveryMode || pick("Direct Delivery", "Penghantaran Terus")}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-white p-3 border border-purple-100">
            <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
              {document.companyName ? pick("Company & Customer Name", "Nama Syarikat & Pelanggan") : pick("Full Name (as per IC)", "Nama Penuh (seperti MyKad)")}
            </p>
            {document.companyName && (
              <p className="font-black text-purple-950 text-sm mt-0.5">{document.companyName}</p>
            )}
            <p className="font-bold text-slate-700 text-xs mt-0.5">
              {document.fullName || document.customerName || "-"}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 border border-purple-100">
            <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">{pick("NRIC / SSM Registration", "MyKad / Pendaftaran SSM")}</p>
            <p className="font-black text-purple-900 font-mono text-sm mt-0.5">{document.icNumber || "-"}</p>
            {document.ssmCert && (
              <p className="font-semibold text-slate-600 text-xs mt-0.5 truncate" title={document.ssmCert}>
                SSM: {document.ssmCert.startsWith("http") ? pick("Attached Document", "Dokumen Terlampir") : document.ssmCert}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-white p-3 border border-purple-100">
            <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">{pick("Active Contact & PIC", "Hubungan Aktif & PIC")}</p>
            <p className="font-bold text-slate-800 mt-0.5">{document.deliveryPhone || "-"} · {document.deliveryContact || "-"}</p>
            {document.picPhone && (
              <p className="font-bold text-purple-700 text-xs mt-0.5">
                {pick("PIC Phone:", "Telefon PIC:")} {document.picPhone}
              </p>
            )}
          </div>
        </div>
      </section>
    )}

    {/* Sijil SSM Preview Card */}
    {document.documentType === "E_INVOICE_CORPORATE" && (document.ssmCert || document.ssmNumber) && (
      <section className="rounded-3xl border border-purple-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-purple-600" />
            <div>
              <h3 className="font-black text-slate-950 text-base">{pick("SSM Certificate (Companies Commission of Malaysia)", "Sijil SSM (Suruhanjaya Syarikat Malaysia)")}</h3>
              <p className="text-xs text-slate-500">{pick("Copy of business registration certificate / SSM supporting document.", "Salinan sijil pendaftaran perniagaan / dokumen sokongan SSM.")}</p>
            </div>
          </div>
          {(document.ssmCert?.startsWith("http") || document.ssmNumber?.startsWith("http")) && (
            <a
              href={document.ssmCert || document.ssmNumber}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-black text-white hover:bg-purple-700 transition shadow-sm shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{pick("View SSM Document", "Lihat Dokumen SSM")}</span>
            </a>
          )}
        </div>

        {(document.ssmCert?.startsWith("http") || document.ssmNumber?.startsWith("http")) ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">{pick("SSM Document Preview:", "Pratonton Dokumen SSM:")}</span>
              <span className="text-[11px] text-slate-400">{pick('If the preview does not appear automatically, please click the "View SSM Document" button above.', 'Jika paparan tidak keluar secara automatik, sila klik butang "Lihat Dokumen SSM" di atas.')}</span>
            </div>
            <div className="w-full h-96 rounded-2xl border border-purple-100 overflow-hidden bg-slate-50 shadow-inner">
              <iframe
                src={getDriveEmbedUrl(document.ssmCert || document.ssmNumber || "")}
                className="w-full h-full border-0"
                title={pick("SSM Certificate Preview", "Pratonton Sijil SSM")}
                allow="autoplay"
              />
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-950 font-bold text-sm">
            {pick("SSM Registration No.:", "Nombor Pendaftaran SSM:")} <span className="font-mono text-purple-900 font-black">{document.ssmCert || document.ssmNumber}</span>
          </div>
        )}
      </section>
    )}

    <section className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-2 lg:p-7">
      <div className="relative lg:col-span-2"><label className="text-xs font-black uppercase tracking-wider text-slate-500">{document.documentType === "E_INVOICE_CORPORATE" ? pick("Customer Master (Optional - Link Only If Existing Customer)", "Induk Pelanggan (Pilihan - Pautkan Jika Pelanggan Sedia Ada)") : pick("Customer Master", "Induk Pelanggan")}</label><div className="relative"><Search className="absolute left-3 top-4 h-4 w-4 text-slate-400" /><input value={query} onChange={event => { setQuery(event.target.value); setCustomer(null); setResults([]) }} className={`${inputClass} pl-9`} placeholder={document.documentType === "E_INVOICE_CORPORATE" ? pick("Search existing customer to link (or leave blank for direct buyer)...", "Cari pelanggan sedia ada untuk dipautkan (atau biarkan kosong untuk pembeli terus)...") : pick("Search Customer ID, Sage ID, or name...", "Cari ID Pelanggan, ID Sage, atau nama...")} /></div>{(searching || results.length > 0) && !customer && <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">{searching ? <p className="p-3 text-sm text-slate-500">{pick("Searching...", "Mencari...")}</p> : results.map(option => <button key={option.id} type="button" onClick={() => { setCustomer(option); setQuery(`${option.customerCode} - ${option.legalName}`); setResults([]) }} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-cyan-50"><p className="text-sm font-black text-slate-900">{option.customerCode} · {option.legalName}</p><p className="text-xs text-slate-500">{option.sageCustomerId ? `${option.sageCustomerId} · ` : ""}{option.creditTermsRaw || pick("No terms", "Tiada terma")} · {option.zone || pick("No zone", "Tiada zon")}</p></button>)}</div>}</div>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Document Type", "Jenis Dokumen")}<select value={document.documentType} onChange={event => setField("documentType", event.target.value)} className={inputClass}><option value="PURCHASE_ORDER">PURCHASE_ORDER</option><option value="E_INVOICE_CORPORATE">E_INVOICE_CORPORATE</option><option value="PROFORMA_INVOICE">PROFORMA_INVOICE</option><option value="INVOICE">INVOICE</option><option value="OTHER">OTHER</option></select></label>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">{document.documentType === "E_INVOICE_CORPORATE" ? pick("E-Invoice Number", "Nombor E-Invoice") : pick("Document Number", "Nombor Dokumen")}<input value={document.documentNumber} onChange={event => setField("documentNumber", event.target.value)} className={inputClass} /></label>
      {document.documentType !== "E_INVOICE_CORPORATE" && (
        <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("PO Number", "Nombor PO")}<input value={document.poNumber} onChange={event => setField("poNumber", event.target.value)} className={inputClass} /></label>
      )}
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Document Date", "Tarikh Dokumen")}<input type="date" value={document.documentDate} onChange={event => setField("documentDate", event.target.value)} className={inputClass} /></label>
      {document.documentType !== "E_INVOICE_CORPORATE" && (
        <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Payment Terms", "Terma Pembayaran")}<input value={document.paymentTermsRaw} onChange={event => setField("paymentTermsRaw", event.target.value)} className={inputClass} /></label>
      )}
      {document.documentType !== "E_INVOICE_CORPORATE" && (
        <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Requested Delivery Date", "Tarikh Penghantaran Diminta")}<input type="date" value={document.requestedDeliveryDate} onChange={event => setField("requestedDeliveryDate", event.target.value)} className={inputClass} /></label>
      )}
      <label className="text-xs font-black uppercase tracking-wider text-slate-500 lg:col-span-2">{pick("Delivery Address", "Alamat Penghantaran")}<textarea rows={3} value={document.deliveryAddress} onChange={event => setField("deliveryAddress", event.target.value)} className={inputClass} /></label>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Delivery Contact", "Pegawai Penerima")}<input value={document.deliveryContact} onChange={event => setField("deliveryContact", event.target.value)} className={inputClass} /></label>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">{pick("Delivery Phone", "Telefon Penghantaran")}<input value={document.deliveryPhone} onChange={event => setField("deliveryPhone", event.target.value)} className={inputClass} /></label>
      {document.documentType === "E_INVOICE_CORPORATE" && (
        <label className="text-xs font-black uppercase tracking-wider text-slate-500 lg:col-span-2">
          {pick("Remarks", "Catatan")}
          <textarea rows={2} value={document.remarks} onChange={event => setField("remarks", event.target.value)} className={inputClass} placeholder={pick("No remarks...", "Tiada catatan...")} />
        </label>
      )}
    </section>

    {/* Multi-PO Batch Breakdown Card */}
    {Boolean(document.subPos && document.subPos.length > 1) && (
      <section className="rounded-3xl border-2 border-cyan-300 bg-gradient-to-br from-cyan-50/90 to-sky-50/90 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cyan-200/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-cyan-600 px-3 py-1 text-xs font-black text-white">
                {pick(`Multi-PO Batch (${document.subPos?.length} POs)`, `Kelompok Pelbagai PO (${document.subPos?.length} PO)`)}
              </span>
              <h3 className="font-black text-slate-950 text-base">{pick("Purchase Order Breakdown in PDF File", "Pecahan Pesanan Belian dalam Fail PDF")}</h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {pick(
                `AI detected ${document.subPos?.length} separate Purchase Orders in this file. All items are merged into the table below for review.`,
                `AI mengesan ${document.subPos?.length} Pesanan Belian berasingan dalam fail ini. Semua item digabungkan ke dalam jadual di bawah untuk semakan.`
              )}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-black uppercase text-cyan-800 tracking-wider">{pick("Total Batch Amount", "Jumlah Amaun Kelompok")}</span>
            <p className="text-xl font-black text-cyan-950">
              {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(document.totals.grandTotal)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {document.subPos?.map((sub, idx) => (
            <div key={`${sub.poNumber}-${idx}`} className="rounded-2xl border border-cyan-200 bg-white p-4 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-sm text-slate-900">{sub.poNumber || `PO #${idx + 1}`}</span>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                    {sub.storeCode ? pick(`Store: ${sub.storeCode}`, `Cawangan: ${sub.storeCode}`) : pick(`Item: ${sub.lines.length}`, `Item: ${sub.lines.length}`)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  {pick("Delivery:", "Penghantaran:")} {sub.requestedDeliveryDate || sub.documentDate || "N/A"}
                </p>
                {sub.deliveryAddress && (
                  <p className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">
                    {sub.deliveryAddress}
                  </p>
                )}
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-bold">{sub.lines.reduce((s, l) => s + l.quantity, 0)} {sub.lines[0]?.uom || "CTN"}</span>
                <span className="text-sm font-black text-slate-950">
                  {new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(sub.grandTotal)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    )}

    {document.documentType !== "E_INVOICE_CORPORATE" && (
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-black text-slate-950">{pick("Order Items", "Item Pesanan")}</h3>
            <p className="text-xs text-slate-500">{pick("Verify SKU, quantity, and price from document. Totals will be calculated automatically.", "Sahkan SKU, kuantiti dan harga daripada dokumen. Jumlah akan dikira secara automatik.")}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const newLine = emptyLine()
              newLine.quantity = 1
              setDocument(previous => ({ ...previous, lines: [...previous.lines, newLine] }))
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-3 py-2 text-xs font-black text-cyan-700 hover:bg-cyan-100 transition"
          >
            <Plus className="h-4 w-4" /> {pick("Add item", "Tambah item")}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full text-sm">
            <thead className="bg-slate-50 text-left text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-3">{pick("SKU / Item", "SKU / Item")}</th>
                <th className="px-3 py-3">{pick("Description", "Penerangan")}</th>
                <th className="px-3 py-3">{pick("Qty", "Ktt")}</th>
                <th className="px-3 py-3">UOM</th>
                <th className="px-3 py-3">{pick("Unit Price (RM)", "Harga Seunit (RM)")}</th>
                <th className="px-3 py-3">{pick("Discount (RM)", "Diskaun (RM)")}</th>
                <th className="px-3 py-3">{pick("Tax (RM)", "Cukai (RM)")}</th>
                <th className="px-3 py-3">{pick("Amount (RM)", "Amaun (RM)")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {document.lines.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center bg-slate-50/50">
                    <p className="text-sm font-bold text-slate-600">{pick("No order items attached in this submission", "Tiada item pesanan dilampirkan dalam penghantaran ini")}</p>
                    <p className="text-xs text-slate-400 mt-1">{pick('Customer E-Invoice details registered. You can add items using "+ Add item" above, or proceed to Approve.', 'Butiran E-Invoice pelanggan telah didaftarkan. Anda boleh menambah item menggunakan "+ Tambah item" di atas, atau teruskan untuk Luluskan.')}</p>
                  </td>
                </tr>
              ) : (
                document.lines.map((line, index) => (
                <tr key={`${line.sku || "line"}-${index}`}>
                  <td className="p-2">
                    <input
                      value={line.sku}
                      onChange={event => updateLine(index, "sku", event.target.value)}
                      className={inputClass}
                      placeholder={pick("SKU Code", "Kod SKU")}
                    />
                    <input
                      value={line.barcode}
                      onChange={event => updateLine(index, "barcode", event.target.value)}
                      className={`${inputClass} text-xs`}
                      placeholder={pick("Barcode", "Kod Bar")}
                    />
                  </td>
                  <td className="p-2">
                    <textarea
                      rows={2}
                      value={line.description}
                      onChange={event => updateLine(index, "description", event.target.value)}
                      className={inputClass}
                      placeholder={pick("Product Description", "Penerangan Produk")}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="0"
                      value={line.quantity === 0 ? "" : line.quantity}
                      onFocus={e => e.target.select()}
                      onChange={event => updateLine(index, "quantity", event.target.value === "" ? 0 : Number(event.target.value))}
                      className={`${inputClass} min-w-20 text-center font-bold`}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      value={line.uom}
                      onChange={event => updateLine(index, "uom", event.target.value)}
                      className={`${inputClass} min-w-16 text-center`}
                      placeholder="CTN"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={line.unitPrice === 0 ? "" : line.unitPrice}
                      onFocus={e => e.target.select()}
                      onChange={event => updateLine(index, "unitPrice", event.target.value === "" ? 0 : Number(event.target.value))}
                      className={`${inputClass} min-w-24 text-right`}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={line.discount === 0 ? "" : line.discount}
                      onFocus={e => e.target.select()}
                      onChange={event => updateLine(index, "discount", event.target.value === "" ? 0 : Number(event.target.value))}
                      className={`${inputClass} min-w-20 text-right`}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={line.tax === 0 ? "" : line.tax}
                      onFocus={e => e.target.select()}
                      onChange={event => updateLine(index, "tax", event.target.value === "" ? 0 : Number(event.target.value))}
                      className={`${inputClass} min-w-20 text-right`}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={line.amount === 0 ? "" : line.amount}
                      onFocus={e => e.target.select()}
                      onChange={event => updateLine(index, "amount", event.target.value === "" ? 0 : Number(event.target.value))}
                      className={`${inputClass} min-w-28 text-right font-black text-slate-900 bg-slate-50 border-slate-300`}
                    />
                  </td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      title={pick("Delete this line item", "Padam baris item ini")}
                      className="rounded-xl p-2.5 text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </section>
    )}

    {document.documentType !== "E_INVOICE_CORPORATE" && (
      <section className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        {(["subtotal", "discount", "freight", "tax", "grandTotal"] as const).map(key => (
          <label key={key} className="text-xs font-black uppercase tracking-wider text-slate-500">
            {totalLabels[key]}
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={document.totals[key] === 0 ? "" : document.totals[key]}
              onFocus={e => e.target.select()}
              onChange={event => updateTotal(key, event.target.value === "" ? 0 : Number(event.target.value))}
              className={`${inputClass} ${key === "grandTotal" ? "bg-cyan-50 font-black text-cyan-900 border-cyan-300 text-base" : ""}`}
            />
          </label>
        ))}
        <label className="text-xs font-black uppercase tracking-wider text-slate-500 sm:col-span-2 lg:col-span-5">
          {pick("Remarks", "Catatan")}
          <textarea rows={2} value={document.remarks} onChange={event => setField("remarks", event.target.value)} className={inputClass} />
        </label>
      </section>
    )}

    </fieldset>
    <section className="sticky bottom-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        {document.documentType === "E_INVOICE_CORPORATE"
          ? pick("E-Invoice Corporate Verification · Cash / Direct Delivery (No SOA Credit Check Required)", "Pengesahan E-Invoice Korporat · Tunai / Penghantaran Terus (Tiada Semakan Kredit SOA Diperlukan)")
          : pick("SOD Review & information verification.", "Semakan SOD & pengesahan maklumat.")}
      </div>
      {canManageDocuments && (
        <div className="flex flex-wrap items-center gap-2">
          {document.documentType === "E_INVOICE_CORPORATE" ? (
            <button
              type="button"
              onClick={approveEInvoice}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-black text-white transition hover:bg-emerald-500 disabled:bg-slate-300 shadow-md"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {pick("Approve E-Invoice", "Luluskan E-Invoice")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={deleteDocument}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-black text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" /> {pick("Delete", "Padam")}
              </button>
              <button
                type="button"
                onClick={reprocessAi}
                disabled={busy}
                title={pick("Reprocess this PDF document using AI", "Proses semula dokumen PDF ini menggunakan AI")}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-black text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-amber-600" />}
                {pick("Reprocess with AI", "Proses Semula dengan AI")}
              </button>
              <button
                type="button"
                onClick={saveReview}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm font-black text-cyan-700 transition hover:bg-cyan-100 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {pick("Save Draft", "Simpan Draf")}
              </button>
              <button
                type="button"
                onClick={forwardToCreditCheck}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-black text-white transition hover:bg-cyan-500 disabled:bg-slate-300 shadow-md"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {pick("Approve & Send to PO-SOA Check", "Lulus & Hantar ke Semakan PO-SOA")}
              </button>
              {canCreateSalesOrder && (
                <button
                  type="button"
                  onClick={createSalesOrder}
                  disabled={busy || !customer}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-500 disabled:bg-slate-300"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {pick("Create SO", "Cipta SO")}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
    {error && <p className="rounded-xl bg-rose-50 p-4 text-sm font-black text-rose-700">{error}</p>}
  </div>
}
