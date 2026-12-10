"use client"

import { useState } from "react"
import { CheckCircle2, XCircle, FileText, ExternalLink, Eye, Building2, User, Landmark, X, Loader2, AlertCircle } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

type DocumentItem = {
  docType?: string
  fileName?: string
  driveUrl?: string
  fileId?: string
  previewUrl?: string
  mimeType?: string
}

type CustomerRegistrationData = {
  id: string
  registrationNo: string
  companyName: string
  companyRegNoNew?: string | null
  companyRegNoOld?: string | null
  tinNo?: string | null
  sstNo?: string | null
  businessType?: string | null
  natureOfBusiness?: string | null
  businessAddress?: string | null
  registeredAddress?: string | null
  businessCommencementDate?: string | null
  annualTurnover?: string | null
  paidUpCapital?: string | null
  contactOffice?: string | null
  contactFax?: string | null
  emailInvoice?: string | null
  msicCode?: string | null
  contacts?: any
  financial?: any
  tradeReferences?: any
  directors?: any
  supportingDocuments?: any
  guarantors?: any
  status: string
  rejectionReason?: string | null
  createdAt: string
  createdCustomer?: { id: string; customerCode: string; legalName: string } | null
}

export function CustomerRegistrationReviewModal({
  item,
  isOpen,
  onClose,
  onRefresh,
}: {
  item: CustomerRegistrationData | null
  isOpen: boolean
  onClose: () => void
  onRefresh: () => void
}) {
  const { pick, tStatus } = useI18n()
  const [activeDocUrl, setActiveDocUrl] = useState<string | null>(null)
  const [activeDriveDirectUrl, setActiveDriveDirectUrl] = useState<string | null>(null)
  const [docTitle, setDocTitle] = useState("")
  const [iframeError, setIframeError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  if (!isOpen || !item) return null

  const supportingDocs: DocumentItem[] = Array.isArray(item.supportingDocuments) ? item.supportingDocuments : []
  const contacts = Array.isArray(item.contacts) ? item.contacts : []
  const financial = item.financial || {}
  const tradeRefs = Array.isArray(item.tradeReferences) ? item.tradeReferences : []
  const directors = Array.isArray(item.directors) ? item.directors : []
  const guarantors = Array.isArray(item.guarantors) ? item.guarantors : []

  // Transform Google Drive URL to preview iframe URL
  const getEmbedUrl = (url?: string, fileId?: string, previewUrl?: string) => {
    if (previewUrl) return previewUrl
    if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`
    if (!url) return ""
    if (url.includes("drive.google.com")) {
      return url.replace(/\/view.*$/, "/preview").replace(/\/edit.*$/, "/preview")
    }
    return url
  }

  const getDirectDriveUrl = (url?: string, fileId?: string) => {
    if (url) return url
    if (fileId) return `https://drive.google.com/file/d/${fileId}/view`
    return "#"
  }

  const handleApprove = async () => {
    if (!confirm(pick(
      `Approve registration for "${item.companyName}" and create record in Customer Master?`,
      `Luluskan pendaftaran untuk "${item.companyName}" dan cipta rekod dalam Induk Pelanggan?`
    ))) return
    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/customer-registrations/${item.id}/approve`, {
        method: "POST"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || pick("Failed to approve application.", "Gagal meluluskan permohonan."))
      alert(data.message)
      onRefresh()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : pick("Failed to approve.", "Gagal meluluskan."))
    } finally {
      setBusy(false)
    }
  }

  const handleReject = async () => {
    const reason = prompt(pick("Rejection Reason is REQUIRED:", "Sebab Penolakan DIPERLUKAN:"))
    if (reason === null) return
    if (!reason.trim()) {
      alert(pick("⚠️ Rejection reason cannot be left blank.", "⚠️ Sebab penolakan tidak boleh dibiarkan kosong."))
      return
    }

    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/customer-registrations/${item.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || pick("Failed to reject application.", "Gagal menolak permohonan."))
      onRefresh()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : pick("Failed to reject.", "Gagal menolak."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md transition-all animate-in fade-in duration-200">
      <div className="relative flex h-[90vh] w-full max-w-5xl flex-col rounded-3xl border border-slate-700 bg-white shadow-2xl overflow-hidden text-slate-900">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-black text-lg text-white">{item.companyName}</h3>
              <p className="text-xs text-slate-400 font-mono">{pick("Application No:", "No. Permohonan:")} {item.registrationNo} · {pick("Date:", "Tarikh:")} {item.createdAt.slice(0, 10)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-black uppercase ${
              item.status === "APPROVED" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
              item.status === "REJECTED" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
              "bg-amber-500/20 text-amber-300 border border-amber-500/30"
            }`}>
              {tStatus(item.status)}
            </span>
            <button onClick={onClose} className="rounded-xl bg-slate-800 p-2 text-slate-400 hover:text-white transition">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          
          {error && <div className="rounded-2xl bg-rose-50 p-4 border border-rose-200 text-rose-700 font-bold text-sm">{error}</div>}

          {item.status === "REJECTED" && item.rejectionReason && (
            <div className="rounded-2xl bg-rose-50/80 p-4 border border-rose-200 text-rose-900 text-xs font-semibold">
              <span className="font-black text-rose-700 uppercase">{pick("Rejection Reason:", "Sebab Penolakan:")}</span> {item.rejectionReason}
            </div>
          )}

          {/* Section A: Company Details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h4 className="flex items-center gap-2 font-black text-slate-900 border-b border-slate-100 pb-3 text-sm">
              <Building2 className="h-4 w-4 text-cyan-600" /> {pick("A. Company Details", "A. Butiran Syarikat")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Company Name", "Nama Syarikat")}</p>
                <p className="font-black text-slate-900 text-sm mt-0.5">{item.companyName}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Company Registration No.", "No. Pendaftaran Syarikat")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{item.companyRegNoNew || item.companyRegNoOld || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Business Type", "Jenis Perniagaan")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{item.businessType || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("TIN / SST No.", "No. TIN / SST")}</p>
                <p className="font-bold text-slate-900 mt-0.5">TIN: {item.tinNo || "-"} · SST: {item.sstNo || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Sector / Nature of Business", "Sektor / Sifat Perniagaan")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{item.natureOfBusiness || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Office Phone / Invoice Email", "Telefon Pejabat / E-mel Invois")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{item.contactOffice || "-"} · {item.emailInvoice || "-"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="font-bold text-slate-500 uppercase">{pick("Business Address", "Alamat Perniagaan")}</p>
                <p className="font-bold text-slate-800 mt-0.5">{item.businessAddress || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Office Operating Hours", "Waktu Operasi Pejabat")}</p>
                <p className="font-black text-cyan-800 mt-0.5">{financial.officeOperatingHours || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Preferred Delivery Time", "Waktu Penghantaran Pilihan")}</p>
                <p className="font-black text-emerald-800 mt-0.5">{financial.preferredDeliveryTime || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Turnover & Paid-Up Capital", "Perolehan & Modal Berbayar")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{pick("Turnover:", "Perolehan:")} {item.annualTurnover || "-"} · {pick("Capital:", "Modal:")} {item.paidUpCapital || "-"}</p>
              </div>
            </div>
          </section>

          {/* Section B: Contact Persons */}
          {contacts.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h4 className="flex items-center gap-2 font-black text-slate-900 border-b border-slate-100 pb-3 text-sm">
                <User className="h-4 w-4 text-cyan-600" /> {pick("B. Contact Persons", "B. Pegawai untuk Dihubungi")}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {contacts.map((c: any, i: number) => (
                  <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="font-black text-cyan-900 uppercase text-[10px]">{c.department}</p>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">{c.name || pick("Name N/A", "Nama Tiada")}</p>
                    <p className="text-slate-600 mt-1">{pick("Tel:", "Tel:")} {c.phone || "-"} · {pick("Email:", "E-mel:")} {c.email || "-"}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section C: Financial Information & Payment Terms */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h4 className="flex items-center gap-2 font-black text-slate-900 border-b border-slate-100 pb-3 text-sm">
              <Landmark className="h-4 w-4 text-cyan-600" /> {pick("C. Banking Information & Payment Terms", "C. Maklumat Perbankan & Terma Pembayaran")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Payment Terms", "Terma Pembayaran")}</p>
                <p className="font-black text-cyan-800 text-sm mt-0.5">{financial.paymentTermsRequested || pick("COD / Standard", "COD / Standard")}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Bank Name", "Nama Bank")}</p>
                <p className="font-black text-slate-900 text-sm mt-0.5">{financial.bankName || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Bank Account No.", "No. Akaun Bank")}</p>
                <p className="font-black text-slate-900 text-sm mt-0.5">{financial.accountNo || "-"}</p>
              </div>
              <div>
                <p className="font-bold text-slate-500 uppercase">{pick("Account Type / SWIFT", "Jenis Akaun / SWIFT")}</p>
                <p className="font-bold text-slate-900 mt-0.5">{financial.bankType || "-"} ({financial.swiftCode || "-"})</p>
              </div>
            </div>
          </section>

          {/* Section D: Supporting Documents (Google Drive PDFs) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h4 className="flex items-center gap-2 font-black text-slate-900 border-b border-slate-100 pb-3 text-sm">
              <FileText className="h-4 w-4 text-cyan-600" /> {pick("D. Supporting Documents", "D. Dokumen Sokongan")}
            </h4>
            {supportingDocs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {supportingDocs.map((doc, idx) => {
                  const embedUrl = getEmbedUrl(doc.driveUrl, doc.fileId, doc.previewUrl)
                  const directUrl = getDirectDriveUrl(doc.driveUrl, doc.fileId)
                  return (
                    <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-cyan-300 transition">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-100 text-cyan-700">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="truncate">
                          <p className="font-bold text-xs text-slate-900 truncate">{doc.docType || doc.fileName || pick(`Document ${idx + 1}`, `Dokumen ${idx + 1}`)}</p>
                          <p className="text-[10px] text-slate-500 truncate">{doc.fileName || pick("Google Drive File", "Fail Google Drive")}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {embedUrl ? (
                          <button
                            onClick={() => {
                              setActiveDocUrl(embedUrl)
                              setActiveDriveDirectUrl(directUrl)
                              setDocTitle(doc.docType || doc.fileName || pick("Document Preview", "Pratonton Dokumen"))
                              setIframeError(false)
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1.5 text-xs font-black text-cyan-800 hover:bg-cyan-100 transition shadow-sm"
                          >
                            <Eye className="h-3.5 w-3.5" /> {pick("Preview", "Pratonton")}
                          </button>
                        ) : null}

                        <a
                          href={directUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                          title={pick("Open directly in Google Drive", "Buka terus di Google Drive")}
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Drive
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">{pick("No supporting documents attached during registration.", "Tiada dokumen sokongan dilampirkan semasa pendaftaran.")}</p>
            )}
          </section>

        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
          <button onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-50 transition">
            {pick("Close Modal", "Tutup")}
          </button>

          {item.status === "PENDING" && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleReject}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-black text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" /> {pick("Reject Application", "Tolak Permohonan")}
              </button>

              <button
                onClick={handleApprove}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-xs font-black text-white hover:bg-cyan-500 transition shadow-md disabled:bg-slate-300"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} {pick("Approve & Register Customer", "Luluskan & Daftar Pelanggan")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Document Preview Sub-Modal */}
      {activeDocUrl && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative flex h-[92vh] w-full max-w-5xl flex-col rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden text-white">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-6 py-3.5">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-cyan-400" />
                <h4 className="font-black text-base text-white">{docTitle}</h4>
              </div>
              <div className="flex items-center gap-2">
                {activeDriveDirectUrl && (
                  <a
                    href={activeDriveDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-slate-700 transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> {pick("Open in Google Drive", "Buka di Google Drive")}
                  </a>
                )}
                <button onClick={() => setActiveDocUrl(null)} className="rounded-xl bg-slate-800 p-2 text-slate-400 hover:text-white transition">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-slate-950 p-2">
              <div className="absolute top-4 left-4 right-4 z-10 rounded-xl bg-slate-900/90 p-2.5 text-xs text-slate-300 border border-slate-800 flex items-center justify-between backdrop-blur">
                <span className="flex items-center gap-2 text-[11px]">
                  <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" /> {pick('If the preview is blocked by Google Drive permissions, please click "Open in Google Drive".', 'Jika pratonton disekat oleh kebenaran Google Drive, sila klik "Buka di Google Drive".')}
                </span>
              </div>

              <iframe
                src={activeDocUrl}
                className="h-full w-full rounded-2xl border border-slate-800 bg-white pt-10"
                title={docTitle}
                allow="autoplay"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
