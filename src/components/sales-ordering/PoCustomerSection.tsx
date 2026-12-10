"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileText,
  Loader2,
  PenSquare,
  Search,
  Sparkles,
} from "lucide-react"
import { PdfPreviewModal } from "./PdfPreviewModal"
import { useI18n } from "@/components/i18n/I18nProvider"

export type CustomerPoItem = {
  id: string
  salesOrderId?: string
  sourceDocumentId?: string | null
  type: "SALES_ORDER" | "CREDIT_CASE" | "INTAKE"
  documentType?: "PURCHASE_ORDER" | "E_INVOICE_CORPORATE" | string
  sourceType?: "PO" | "E_INVOICE" | "SALES_ORDER"
  poNumber: string
  customerName: string
  documentDate: string
  amount: number
  status: "APPROVED" | "PENDING_SOA" | "REJECTED" | "HOLD"
  isMultiPo?: boolean
  subPoCount?: number
  poR2ObjectKey?: string | null
  soaR2ObjectKey?: string | null
  rejectionReason?: string | null
  createdAt: string
  uploadedBy: string
  icNumber?: string | null
  deliveryMode?: string | null
}

export function PoCustomerSection({ items = [] }: { items?: CustomerPoItem[] }) {
  const router = useRouter()
  const { pick } = useI18n()
  const [activeTab, setActiveTab] = useState<"APPROVED" | "PENDING">("APPROVED")
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "PO" | "E_INVOICE" | "SALES_ORDER">("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [previewKey, setPreviewKey] = useState<string | null>(null)
  const [previewTitle, setPreviewTitle] = useState("")
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const safeItems = Array.isArray(items) ? items : []

  async function handleApproveEInvoice(id: string) {
    if (!confirm(pick(
      "Confirm approve this E-Invoice? An Approved Sales Order will be created.",
      "Sahkan kelulusan E-Invoice ini? Pesanan Jualan (SO) Diluluskan akan dicipta."
    ))) return
    setApprovingId(id)
    try {
      const res = await fetch(`/api/sales-ordering/e-invoice/${id}/approve`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || pick("Failed to approve E-Invoice.", "Gagal meluluskan E-Invoice."))
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : pick("Error approving E-Invoice.", "Ralat meluluskan E-Invoice."))
    } finally {
      setApprovingId(null)
    }
  }

  useEffect(() => {
    if (!openMenuId) return
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target?.closest("[data-pdf-menu]")) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener("click", handleOutsideClick)
    return () => document.removeEventListener("click", handleOutsideClick)
  }, [openMenuId])

  const approvedItems = safeItems.filter(item => item.status === "APPROVED")
  const pendingItems = safeItems.filter(item => item.status === "PENDING_SOA" || item.status === "HOLD")

  const currentList = activeTab === "APPROVED" ? approvedItems : pendingItems

  const filteredList = currentList.filter(item => {
    const itemSource = item.documentType === "E_INVOICE_CORPORATE" || item.sourceType === "E_INVOICE"
      ? "E_INVOICE"
      : item.type === "SALES_ORDER"
        ? "SALES_ORDER"
        : "PO"

    if (sourceFilter !== "ALL" && itemSource !== sourceFilter) return false

    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      item.customerName.toLowerCase().includes(q) ||
      item.poNumber.toLowerCase().includes(q) ||
      item.uploadedBy.toLowerCase().includes(q) ||
      (item.icNumber && item.icNumber.toLowerCase().includes(q))
    )
  })

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(val)

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-cyan-600" />
            <h2 className="text-2xl font-black text-slate-950">{pick("Documents", "Dokumen")}</h2>
          </div>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {pick("Document and order tracking by approval status and source.", "Penjejakan dokumen dan pesanan mengikut status kelulusan dan sumber.")}
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={pick("Search PO, Customer, IC...", "Cari PO, Pelanggan, MyKad...")}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-xs font-bold text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white focus:ring-2 focus:ring-cyan-100"
          />
        </div>
      </div>

      {/* Tabs & Source Filters */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Status Tabs */}
          <div className="inline-flex rounded-2xl bg-slate-100 p-1.5 border border-slate-200">
            <button
              onClick={() => setActiveTab("APPROVED")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition ${
                activeTab === "APPROVED"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {pick("Approved", "Diluluskan")} ({approvedItems.length})
            </button>
            <button
              onClick={() => setActiveTab("PENDING")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition ${
                activeTab === "PENDING"
                  ? "bg-white text-amber-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Clock className="h-4 w-4 text-amber-600" />
              {pick("Pending", "Menunggu")} ({pendingItems.length})
            </button>
          </div>

          {/* Document Source Filter Pills */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setSourceFilter("ALL")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                sourceFilter === "ALL"
                  ? "bg-slate-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {pick("All", "Semua")}
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("PO")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                sourceFilter === "PO"
                  ? "bg-cyan-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {pick("Purchase Orders", "Pesanan Belian (PO)")}
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("E_INVOICE")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                sourceFilter === "E_INVOICE"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {pick("E-Invoice Forms", "Borang E-Invoice")}
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter("SALES_ORDER")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                sourceFilter === "SALES_ORDER"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              {pick("Sales Orders", "Pesanan Jualan (SO)")}
            </button>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{pick("Subsection Total Value", "Jumlah Nilai Bahagian")}</p>
          <p className="text-base font-black text-slate-900">
            {formatCurrency(filteredList.reduce((acc, i) => acc + i.amount, 0))}
          </p>
        </div>
      </div>

      {/* Item List */}
      <div className="mt-6">
        {filteredList.length ? (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {filteredList.map(item => {
              const isEInvoice = item.documentType === "E_INVOICE_CORPORATE" || item.sourceType === "E_INVOICE"
              const isManualPo = !isEInvoice && Boolean(
                (item.poR2ObjectKey && item.poR2ObjectKey.startsWith("google-form-submissions/")) ||
                item.uploadedBy === "Google Form Webhook"
              )

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between px-2 transition hover:bg-slate-50/80 rounded-xl"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${
                        item.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-black text-slate-950 text-sm">{item.poNumber || pick("PO No. N/A", "No. PO Tiada")}</p>
                        {/* Source Badge */}
                        {item.documentType === "E_INVOICE_CORPORATE" || item.sourceType === "E_INVOICE" ? (
                          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-800">
                            {pick("E-Invoice Form", "Borang E-Invoice")}
                          </span>
                        ) : item.type === "SALES_ORDER" ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            {pick("Sales Order", "Pesanan Jualan (SO)")}
                          </span>
                        ) : (
                          <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-black text-cyan-800">
                            {pick("PO Document", "Dokumen PO")}
                          </span>
                        )}

                        {item.isMultiPo && (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                            {item.subPoCount ? pick(`${item.subPoCount} POs Batch`, `Kelompok ${item.subPoCount} PO`) : pick("Multi-PO Batch", "Kelompok Pelbagai PO")}
                          </span>
                        )}
                        {item.deliveryMode && (
                          <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                            {item.deliveryMode}
                          </span>
                        )}
                        {item.icNumber && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                            IC: {item.icNumber}
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-400">·</span>
                        <p className="font-black text-slate-700 text-sm">{item.customerName}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pick("Date:", "Tarikh:")} {item.documentDate || "N/A"} · {pick("Uploaded by", "Dimuat naik oleh")} {item.uploadedBy}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="text-right">
                      <p className="text-sm font-black text-slate-950">{formatCurrency(item.amount)}</p>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                          item.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : isEInvoice
                              ? "bg-purple-100 text-purple-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isEInvoice
                          ? item.status === "APPROVED"
                            ? pick("Approved", "Diluluskan")
                            : pick("Pending Approval", "Menunggu Kelulusan")
                          : item.status === "APPROVED"
                            ? pick("SOA Approved", "SOA Diluluskan")
                            : pick("Pending SOA", "Menunggu SOA")}
                      </span>
                    </div>

                    {/* Actions Container */}
                    <div className="flex items-center gap-2">
                      {/* PDF Interactive Preview Menu / Button */}
                      {isEInvoice ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const pdfId = item.sourceDocumentId || item.id
                              setPreviewKey(`/api/sales-ordering/pdf/e-invoice/${pdfId}?refresh=true`)
                              setPreviewTitle(`${pick("E-Invoice Corporate", "E-Invoice Korporat")} - ${item.customerName} (${item.poNumber || item.icNumber || pick("Form", "Borang")})`)
                            }}
                            title={pick("View E-Invoice PDF", "Lihat PDF E-Invoice")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-black text-purple-800 transition hover:bg-purple-100 shadow-sm"
                          >
                            <FileText className="h-4 w-4 text-purple-600" />
                            <span>PDF</span>
                          </button>
                          {item.status !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => handleApproveEInvoice(item.id)}
                              disabled={approvingId === item.id}
                              title={pick("Direct Approve E-Invoice", "Luluskan E-Invoice Terus")}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700 shadow-sm transition disabled:opacity-50"
                            >
                              {approvingId === item.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )}
                              <span>{pick("Approve", "Luluskan")}</span>
                            </button>
                          )}
                        </>
                      ) : isManualPo ? (
                        <div className="relative" data-pdf-menu>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation()
                              setOpenMenuId(openMenuId === item.id ? null : item.id)
                            }}
                            aria-haspopup="menu"
                            aria-expanded={openMenuId === item.id}
                            title={pick("Manual PO PDF Variant Options", "Pilihan Varian PDF PO Manual")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-black text-cyan-800 transition hover:bg-cyan-100 shadow-sm"
                          >
                            <FileText className="h-4 w-4 text-cyan-600" />
                            <span>PDF</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-cyan-600 transition-transform duration-200 ${
                                openMenuId === item.id ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {openMenuId === item.id && (
                            <div
                              role="menu"
                              aria-orientation="vertical"
                              onKeyDown={e => {
                                if (e.key === "Escape") setOpenMenuId(null)
                              }}
                              className="absolute right-0 top-full z-30 mt-1.5 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  const pdfId = item.sourceDocumentId || item.id
                                  setPreviewKey(`/api/sales-ordering/pdf/po/${pdfId}?variant=internal`)
                                  setPreviewTitle(`${pick("Internal Copy", "Salinan Dalaman")} - ${item.customerName} (${item.poNumber})`)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-800 transition hover:bg-cyan-50 hover:text-cyan-900"
                              >
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cyan-100 text-cyan-700 font-black text-[10px]">
                                  IN
                                </div>
                                <div>
                                  <p className="font-black text-slate-900 text-xs">{pick("Internal Copy", "Salinan Dalaman")}</p>
                                  <p className="text-[10px] text-slate-500 font-normal">{pick("SOA Review & Audit Trail", "Semakan SOA & Jejak Audit")}</p>
                                </div>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  const pdfId = item.sourceDocumentId || item.id
                                  setPreviewKey(`/api/sales-ordering/pdf/po/${pdfId}?variant=external`)
                                  setPreviewTitle(`${pick("External Copy", "Salinan Luaran")} - ${item.customerName} (${item.poNumber})`)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-800 transition hover:bg-slate-100 hover:text-slate-900 mt-1"
                              >
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 font-black text-[10px]">
                                  EX
                                </div>
                                <div>
                                  <p className="font-black text-slate-900 text-xs">{pick("External Copy", "Salinan Luaran")}</p>
                                  <p className="text-[10px] text-slate-500 font-normal">{pick("Official Customer Copy", "Salinan Rasmi Pelanggan")}</p>
                                </div>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : item.poR2ObjectKey ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewKey(item.poR2ObjectKey || null)
                            setPreviewTitle(`${pick("Original PO Preview", "Pratonton PO Asal")} - ${item.customerName} (${item.poNumber})`)
                          }}
                          title={pick("Original PDF Preview", "Pratonton PDF Asal")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100 shadow-sm"
                        >
                          <Eye className="h-4 w-4 text-slate-500" />
                          PDF
                        </button>
                      ) : (
                        <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-500">
                          {pick("Form Order", "Pesanan Borang")}
                        </span>
                      )}

                      {/* Review/View Link */}
                      {item.type === "INTAKE" && (
                        <Link
                          href={`/forms/sales-ordering/intake/${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-800 transition hover:bg-amber-100 shadow-sm"
                        >
                          <PenSquare className="h-4 w-4 text-amber-600" />
                          {pick("Review", "Semak")}
                        </Link>
                      )}
                      {item.type === "CREDIT_CASE" && (
                        <Link
                          href={`/forms/sales-ordering/credit-check?highlight=${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-50 shadow-sm"
                        >
                          <Eye className="h-4 w-4 text-slate-500" />
                          {pick("View", "Lihat")}
                        </Link>
                      )}
                      {item.type === "SALES_ORDER" && (
                        <Link
                          href={`/forms/sales-ordering/orders/${item.salesOrderId || item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800 transition hover:bg-emerald-100 shadow-sm"
                        >
                          <Eye className="h-4 w-4 text-emerald-600" />
                          {pick("View", "Lihat")}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center">
            <FileText className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-bold text-slate-600">
              {pick("No documents found in this category.", "Tiada dokumen ditemui dalam kategori ini.")}
            </p>
            <p className="text-xs text-slate-400">{pick("Upload a new PO in AI Intake or submit an E-Invoice form to get started.", "Muat naik PO baharu di Kemasukan AI atau hantar borang E-Invoice untuk bermula.")}</p>
          </div>
        )}
      </div>

      {/* PDF Modal */}
      <PdfPreviewModal
        isOpen={Boolean(previewKey)}
        onClose={() => setPreviewKey(null)}
        r2ObjectKey={previewKey}
        title={previewTitle}
      />
    </section>
  )
}
