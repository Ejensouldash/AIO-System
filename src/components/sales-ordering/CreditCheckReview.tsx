"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2, Clock3, XCircle, AlertTriangle, ShieldAlert, FileCheck2, Scale, Paperclip, ArrowRight } from "lucide-react"
import type { CheckMode, AgingSummary } from "@/lib/sales-ordering/decision-engine"
import { useI18n } from "@/components/i18n/I18nProvider"

type Check = { code: string; label: string; severity: "PASS" | "REJECT" | "HOLD"; evidence: string; requiredAction: string }
type Result = {
  checkMode?: CheckMode
  recommendation: "APPROVE" | "HOLD" | "REJECT"
  primaryReason?: string
  reasons: string[]
  checks?: Check[]
  ruleVersion?: string
  identityMatch: boolean
  amountMatchInvoice: string | null
  outstandingAtPoDate: number
  overdueTotal?: number
  agingSummary?: AgingSummary
  aging: Array<{ invoiceNumber: string; invoiceDate: string; amount: number; dueDate: string; statusAtPoDate: string }>
}

export function CreditCheckReview({
  id,
  result,
  poDate,
  poNumber,
  poTotal,
  canDecide,
  finalDecision,
  status: currentStatus,
  financeRemarks,
  financeEvidenceUrl,
  financeEvidenceName,
}: {
  id: string
  result: Result
  poDate: string
  poNumber: string
  poTotal: number
  canDecide: boolean
  finalDecision: string | null
  status?: string
  financeRemarks?: string | null
  financeEvidenceUrl?: string | null
  financeEvidenceName?: string | null
}) {
  const router = useRouter()
  const { pick, tStatus } = useI18n()
  const [justification, setJustification] = useState(financeRemarks || "")
  const [evidenceUrl, setEvidenceUrl] = useState(financeEvidenceUrl || "")
  const [evidenceName, setEvidenceName] = useState(financeEvidenceName || "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const checkMode = result.checkMode || "PO_CREDIT_CHECK"
  const isPoMode = checkMode === "PO_CREDIT_CHECK"

  const isApproved = finalDecision === "PROCEED" || (!finalDecision && (currentStatus === "READY_FOR_SO" || currentStatus === "APPROVE" || result.recommendation === "APPROVE"))
  const isRejected = finalDecision === "REJECT" || finalDecision === "REJECTED" || (!finalDecision && (currentStatus === "REJECTED" || currentStatus === "REJECT" || result.recommendation === "REJECT"))
  const isHold = !isApproved && !isRejected

  const statusDisplay = isApproved
    ? {
        icon: CheckCircle2,
        text: finalDecision === "PROCEED" ? pick("PROCEED (Manual Credit Release)", "TERUSKAN (Pelepasan Kredit Manual)") : pick("APPROVED (Auto Passed)", "DILULUSKAN (Lulus Automatik)"),
        subtitle: isPoMode ? pick("PASSED - Account Overdue-Free & Ready for Sales Order", "LULUS - Akaun Bebas Tunggakan & Sedia untuk Pesanan Jualan (SO)") : pick("PASSED - Invoice Document Matches SOA Exactly", "LULUS - Dokumen Invois Sepadan Tepat dengan SOA"),
        style: "border-emerald-300 bg-emerald-50 text-emerald-900",
      }
    : isRejected
      ? {
          icon: XCircle,
          text: pick("REJECTED (Blocked)", "DITOLAK (Disekat)"),
          subtitle: isPoMode ? pick("REJECTED - Overdue Invoices / Credit Issues (Requires BD Follow-up)", "DITOLAK - Invois Tertunggak / Isu Kredit (Memerlukan Tindakan Susulan BD)") : pick("REJECTED - Invoice Does Not Match SOA Ledger", "DITOLAK - Invois Tidak Sepadan dengan Lejar SOA"),
          style: "border-rose-300 bg-rose-50 text-rose-900",
        }
      : {
          icon: Clock3,
          text: pick("ON_HOLD (Finance Review)", "DITANGGUHKAN (Semakan Kewangan)"),
          subtitle: pick("Awaiting Payment Verification & Finance Team Decision", "Menunggu Pengesahan Pembayaran & Keputusan Pasukan Kewangan"),
          style: "border-amber-300 bg-amber-50 text-amber-900",
        }
  
  const StatusIcon = statusDisplay.icon
  const checks = result.checks || []
  const primaryReason = result.primaryReason || result.reasons?.[0] || pick("Evaluation completed.", "Penilaian selesai.")

  async function decide(decision: "PROCEED" | "REJECT" | "APPROVE_EXCEPTION") {
    if (!justification.trim()) {
      setError(pick("⚠️ Finance comments / justification are REQUIRED before saving decision.", "⚠️ Ulasan / justifikasi Kewangan DIPERLUKAN sebelum menyimpan keputusan."))
      return
    }
    setBusy(true)
    setError("")
    try {
      const response = await fetch(`/api/sales-ordering/credit-check/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          justification: justification.trim(),
          financeRemarks: justification.trim(),
          financeEvidenceUrl: evidenceUrl.trim() || undefined,
          financeEvidenceName: evidenceName.trim() || undefined,
        })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || pick("Failed to save decision.", "Gagal menyimpan keputusan."))
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to save decision.", "Gagal menyimpan keputusan."))
    } finally {
      setBusy(false)
    }
  }

  const summary = result.agingSummary || {
    current: 0,
    month1: 0,
    month2: 0,
    month3Plus: 0,
    totalOutstanding: result.outstandingAtPoDate || 0,
    totalOverdue: result.overdueTotal || 0,
  }

  return (
    <div className="space-y-6">
      {/* Mode Header Banner */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-100 bg-slate-900 px-5 py-3.5 text-white shadow-sm">
        <div className="flex items-center gap-2">
          {isPoMode ? <FileCheck2 className="h-4 w-4 text-cyan-400" /> : <Scale className="h-4 w-4 text-purple-400" />}
          <span className="text-xs font-black uppercase tracking-widest text-slate-300">
            {pick("Active Evaluation Mode:", "Mod Penilaian Aktif:")} <span className={isPoMode ? "text-cyan-300" : "text-purple-300"}>{isPoMode ? pick("PO Credit Check (SOD & Finance Workflow)", "Semakan Kredit PO (Aliran Kerja SOD & Kewangan)") : pick("Invoice vs SOA Reconciliation", "Penyesuaian Invois vs SOA")}</span>
          </span>
        </div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] font-black text-slate-300">{pick("Rule Engine", "Enjin Peraturan")} {result.ruleVersion || "V3"}</span>
      </div>

      {/* Primary Decision Banner */}
      <section className={`rounded-3xl border-2 p-6 shadow-sm ${statusDisplay.style}`}>
        <div className="flex items-start gap-4">
          <StatusIcon className="mt-1 h-9 w-9 shrink-0" />
          <div>
            <p className="text-xs font-black tracking-[0.2em] opacity-80">{pick("FINANCIAL CONTROL STATUS / CREDIT DECISION", "STATUS KAWALAN KEWANGAN / KEPUTUSAN KREDIT")}</p>
            <h3 className="mt-1 text-3xl font-black">{statusDisplay.text}</h3>
            <p className="mt-1 text-sm font-bold opacity-90">{statusDisplay.subtitle}</p>
            <p className="mt-3 text-xs font-semibold opacity-80">{pick("PO/Invoice Reference:", "Rujukan PO/Invois:")} <span className="font-bold">{poNumber || "-"}</span> · {pick("Amount:", "Amaun:")} <span className="font-bold">RM {poTotal.toFixed(2)}</span> · {pick("PO Date:", "Tarikh PO:")} <span className="font-bold">{poDate || "-"}</span></p>
          </div>
        </div>
        <div className="mt-5 rounded-2xl bg-white/80 p-4 text-sm font-bold shadow-xs">
          <p className="text-xs font-black uppercase text-slate-500">{pick("System Primary Reason / Justification:", "Sebab Utama / Justifikasi Sistem:")}</p>
          <p className="mt-1 text-slate-900">{primaryReason}</p>
        </div>
      </section>

      {/* Detailed Rules Check Table */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-slate-950">{pick("Financial Control Checks (Decision Checks)", "Semakan Kawalan Kewangan (Semakan Keputusan)")}</h3>
            <p className="mt-1 text-sm text-slate-500">{pick("Verification results of 5 key credit risk and ledger control checks.", "Keputusan pengesahan bagi 5 semakan utama risiko kredit dan kawalan lejar.")}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">{checks.length} {pick("Checks", "Semakan")}</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-950 text-white">
              <tr>
                <th className="px-4 py-3">{pick("Check", "Semakan")}</th>
                <th className="px-4 py-3">{pick("Status", "Status")}</th>
                <th className="px-4 py-3">{pick("Evidence / Reference Data", "Bukti / Data Rujukan")}</th>
                <th className="px-4 py-3">{pick("Required Action", "Tindakan Diperlukan")}</th>
              </tr>
            </thead>
            <tbody>
              {checks.map(check => (
                <tr key={check.code} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-3 font-black text-slate-950">{check.label}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${check.severity === "PASS" ? "bg-emerald-100 text-emerald-800" : check.severity === "REJECT" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                      {tStatus(check.severity)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{check.evidence}</td>
                  <td className="px-4 py-3 text-slate-500">{check.requiredAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Aging Breakdown & Account Analysis */}
      <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-black text-slate-950">{pick("Debt Aging Analysis (Aging Analysis) as of SOA Statement Date", "Analisis Penuaan Hutang setakat Tarikh Penyata SOA")}</h3>
          <p className="mt-1 text-sm text-slate-500">{pick("Breakdown of invoice status according to credit maturity terms (Credit Term 30 Days).", "Pecahan status invois mengikut terma tempoh kredit (Terma Kredit 30 Hari).")}</p>
        </div>

        {/* Aging Metric Cards */}
        <div className="grid gap-3 p-5 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-black text-slate-500">{pick("CURRENT (NOT DUE)", "SEMASA (BELUM MATANG)")}</p>
            <p className="mt-1 text-lg font-black text-slate-900">
              {summary.current < 0 ? `-RM ${Math.abs(summary.current).toFixed(2)}` : `RM ${summary.current.toFixed(2)}`}
            </p>
            {summary.current < 0 && (
              <span className="mt-1 inline-block text-[11px] font-bold text-emerald-700">
                {pick("(Overpayment / Advance)", "(Lebihan Bayaran / Pendahuluan)")}
              </span>
            )}
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
            <p className="text-xs font-black text-amber-700">{pick("1 - 30 DAYS OVERDUE", "1 - 30 HARI TERTUNGGAK")}</p>
            <p className="mt-1 text-lg font-black text-amber-900">RM {summary.month1.toFixed(2)}</p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
            <p className="text-xs font-black text-orange-700">{pick("31 - 60 DAYS OVERDUE", "31 - 60 HARI TERTUNGGAK")}</p>
            <p className="mt-1 text-lg font-black text-orange-900">RM {summary.month2.toFixed(2)}</p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-black text-rose-700">&gt; {pick("60 DAYS OVERDUE", "60 HARI TERTUNGGAK")}</p>
            <p className="mt-1 text-lg font-black text-rose-900">RM {summary.month3Plus.toFixed(2)}</p>
          </div>
        </div>

        <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-900 p-4 text-white">
            <p className="text-xs font-black text-slate-400">{pick("TOTAL OUTSTANDING", "JUMLAH TERTUNGGAK KESELURUHAN")}</p>
            <p className="mt-1 text-2xl font-black text-white">RM {summary.totalOutstanding.toFixed(2)}</p>
            {summary.current < 0 && (
              <p className="mt-1 text-xs font-bold text-emerald-400">
                {pick(`Account in advance credit status (RM ${Math.abs(summary.current).toFixed(2)})`, `Akaun dalam status kredit pendahuluan (RM ${Math.abs(summary.current).toFixed(2)})`)}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-rose-950 p-4 text-white">
            <p className="text-xs font-black text-rose-300">{pick("TOTAL OVERDUE", "JUMLAH LEWAT TEMPOH")}</p>
            <p className="mt-1 text-2xl font-black text-rose-200">RM {summary.totalOverdue.toFixed(2)}</p>
          </div>
        </div>

        {/* Invoices List Table */}
        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-4 py-3">{pick("Invoice No.", "No. Invois")}</th>
                <th className="px-4 py-3">{pick("Invoice Date", "Tarikh Invois")}</th>
                <th className="px-4 py-3">{pick("Amount (RM)", "Amaun (RM)")}</th>
                <th className="px-4 py-3">{pick("Due Date", "Tarikh Matang")}</th>
                <th className="px-4 py-3">{pick("Status on SOA", "Status dalam SOA")}</th>
              </tr>
            </thead>
            <tbody>
              {result.aging.map(row => (
                <tr key={row.invoiceNumber} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-black text-slate-950">{row.invoiceNumber}</td>
                  <td className="px-4 py-3">{row.invoiceDate}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">RM {row.amount.toFixed(2)}</td>
                  <td className="px-4 py-3">{row.dueDate}</td>
                  <td className="px-4 py-3 font-bold">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs ${
                      row.statusAtPoDate === "Overdue" || row.statusAtPoDate === "Strictly Overdue"
                        ? "bg-rose-100 text-rose-800"
                        : row.statusAtPoDate === "Selesai dibayar" || row.statusAtPoDate === "Paid in full"
                          ? "bg-emerald-100 text-emerald-800"
                          : row.statusAtPoDate === "Belum matang" || row.statusAtPoDate === "Current"
                            ? "bg-cyan-100 text-cyan-800"
                            : "bg-slate-100 text-slate-700"
                    }`}>
                      {row.statusAtPoDate === "Selesai dibayar" || row.statusAtPoDate === "Paid in full"
                        ? pick("Paid in full", "Selesai dibayar")
                        : row.statusAtPoDate === "Belum matang" || row.statusAtPoDate === "Current"
                          ? pick("Current", "Belum matang")
                          : row.statusAtPoDate === "Overdue"
                            ? pick("Overdue", "Tertunggak")
                            : row.statusAtPoDate === "Strictly Overdue"
                              ? pick("Strictly Overdue", "Tertunggak Kritikal")
                              : row.statusAtPoDate}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Approved / Ready for Sales Order Action Card */}
      {isApproved && (
        <section className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/80 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-emerald-950">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
            <div>
              <h3 className="text-lg font-black">{pick("Order Passed Credit Control (Ready for Sales Order)", "Pesanan Lulus Kawalan Kredit (Sedia untuk Pesanan Jualan)")}</h3>
              <p className="text-xs text-emerald-800 font-semibold mt-0.5">
                {pick("All financial control criteria met and account is free of overdue debt. SOD may proceed with Sales Order generation.", "Semua kriteria kawalan kewangan dipenuhi dan akaun bebas daripada hutang tertunggak. SOD boleh meneruskan penjanaan Pesanan Jualan (SO).")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/forms/sales-ordering"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-xs font-black text-white shadow-md hover:bg-emerald-700 transition"
            >
              <CheckCircle2 className="h-4 w-4" /> {pick("Open Sales Ordering Form", "Buka Borang Pesanan Jualan")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Finance Workflow Decision Form for ON_HOLD or REJECT cases */}
      {(isHold || isRejected) && !finalDecision && canDecide && (
        <section className={`rounded-3xl border-2 p-6 shadow-sm space-y-4 ${isRejected ? "border-rose-300 bg-rose-50/80" : "border-amber-300 bg-amber-50/80"}`}>
          <div className="flex items-center gap-3 text-slate-950">
            {isRejected ? <ShieldAlert className="h-6 w-6 text-rose-600" /> : <AlertTriangle className="h-6 w-6 text-amber-600" />}
            <div>
              <h3 className="text-lg font-black">
                {isRejected ? pick("Financial Override / Exception Decision (Finance Review)", "Keputusan Pengecualian / Pelepasan Kewangan (Semakan Kewangan)") : pick("Finance Review & Credit Release Decision", "Semakan Kewangan & Keputusan Pelepasan Kredit")}
              </h3>
              <p className="text-xs text-slate-700 font-semibold mt-0.5">
                {isRejected
                  ? pick("This order is blocked by the system. If the customer has settled payment or received special approval, Finance may release credit under exception.", "Pesanan ini disekat oleh sistem. Jika pelanggan telah menjelaskan bayaran atau mendapat kelulusan khas, Kewangan boleh melepaskan kredit secara pengecualian.")
                  : pick("PO is placed under ON_HOLD status while Finance verifies the latest payment receipt or management approval.", "PO diletakkan di bawah status DITANGGUHKAN sementara Kewangan mengesahkan resit bayaran terkini atau kelulusan pengurusan.")}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-slate-900">
              {pick("Finance Audit Comments / Justification", "Ulasan Audit Kewangan / Justifikasi")} <span className="text-rose-600">{pick("* (REQUIRED)", "* (WAJIB)")}</span>
            </label>
            <textarea
              value={justification}
              onChange={e => { setJustification(e.target.value); setError(""); }}
              className="mt-2 min-h-24 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm font-semibold shadow-xs focus:border-cyan-600 focus:outline-none"
              placeholder={pick("Example: Finance confirmed payment of RM 5,000 was received on 10/08/2026. Credit released for this PO...", "Contoh: Kewangan mengesahkan bayaran RM 5,000 telah diterima pada 10/08/2026. Kredit dilepaskan untuk PO ini...")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-900">{pick("Payment Receipt / Evidence Link (URL Evidence)", "Pautan Resit Bayaran / Bukti (URL Bukti)")}</label>
              <input
                type="text"
                value={evidenceUrl}
                onChange={e => setEvidenceUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-900">{pick("Evidence Document Name (Attachment Name)", "Nama Dokumen Bukti (Nama Lampiran)")}</label>
              <input
                type="text"
                value={evidenceName}
                onChange={e => setEvidenceName(e.target.value)}
                placeholder="Payment_Receipt_Aug2026.pdf"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button
              disabled={busy || !justification.trim()}
              onClick={() => decide("PROCEED")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-md hover:bg-emerald-700 transition disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> {pick("PROCEED (Payment Verified & SOD Can Process)", "TERUSKAN (Bayaran Disahkan & SOD Boleh Proses)")}
            </button>
            <button
              disabled={busy || !justification.trim()}
              onClick={() => decide("REJECT")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-black text-white shadow-md hover:bg-rose-700 transition disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" /> {pick("REJECT (Reject & Send Notification to BD Follow-up)", "TOLAK (Tolak & Hantar Notifikasi Tindakan Susulan BD)")}
            </button>
          </div>

          {error && <p className="text-sm font-bold text-rose-700">{error}</p>}
        </section>
      )}

      {/* Recorded Finance Decision Banner */}
      {finalDecision && (
        <section className={`rounded-2xl border p-5 shadow-xs ${finalDecision === "PROCEED" ? "bg-emerald-50 border-emerald-200 text-emerald-950" : "bg-rose-50 border-rose-200 text-rose-950"}`}>
          <h4 className="font-black text-sm uppercase tracking-wider">{pick("Official Finance Reviewer Decision:", "Keputusan Rasmi Penyemak Kewangan:")} {tStatus(finalDecision)}</h4>
          <p className="mt-2 text-xs font-semibold">{pick("Comments:", "Ulasan:")} {financeRemarks || justification || "-"}</p>
          {financeEvidenceUrl && (
            <p className="mt-2 text-xs font-bold">
              {pick("Evidence Document:", "Dokumen Bukti:")}{" "}
              <a href={financeEvidenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-cyan-700 underline">
                <Paperclip className="h-3.5 w-3.5" /> {financeEvidenceName || pick("View Payment Evidence", "Lihat Bukti Pembayaran")}
              </a>
            </p>
          )}
        </section>
      )}
    </div>
  )
}
