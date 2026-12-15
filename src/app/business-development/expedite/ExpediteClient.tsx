"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Loader2, PauseCircle, Wallet, XCircle, Zap } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"
import { cancelExpediteRequest, createExpediteRequest, decideExpediteRequest } from "@/app/actions/bd-expedite"
import { expediteStatusLabel } from "@/components/business-development/stage"

export type EligibleOrder = { salesOrderId: string; label: string }
export type ExpediteRow = {
  id: string
  referenceNo: string
  status: string
  neededBy: string | null
  urgencyNote: string
  decisionNote: string | null
  requestedBy: string | null
  requestedById: string
  decidedBy: string | null
  decidedAt: string | null
  createdAt: string
  soId: string
  soNo: string
  soStatus: string
  paymentStatus: string
  invoiceNo: string | null
  poNumber: string | null
  logNo: string | null
  customerName: string
}

const STATUS_CLASS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  QC_HOLD: "bg-orange-50 text-orange-700 border-orange-200",
  PAYMENT_HOLD: "bg-red-50 text-red-700 border-red-200",
  CANCELLED: "bg-slate-100 text-slate-500 border-slate-200",
}

export function ExpediteClient({
  rows,
  eligible,
  preselectSoId,
  canRequest,
  canDecide,
  canCancelAll,
  currentUserId,
}: {
  rows: ExpediteRow[]
  eligible: EligibleOrder[]
  preselectSoId: string | null
  canRequest: boolean
  canDecide: boolean
  canCancelAll: boolean
  currentUserId: string
}) {
  const { pick, formatDate, formatDateTime, tStatus } = useI18n()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [soId, setSoId] = useState(preselectSoId || "")
  const [neededBy, setNeededBy] = useState("")
  const [note, setNote] = useState("")
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState<"OPEN" | "ALL">("OPEN")

  const visible = filter === "OPEN" ? rows.filter(r => r.status !== "CANCELLED" && r.status !== "APPROVED") : rows

  function run(fn: () => Promise<{ success: boolean; error?: string; referenceNo?: string }>, okText: string) {
    setMessage(null)
    startTransition(async () => {
      const res = await fn()
      if (res.success) {
        setMessage({ text: res.referenceNo ? `${okText} (${res.referenceNo})` : okText, error: false })
        router.refresh()
      } else setMessage({ text: res.error || "Error", error: true })
    })
  }

  return (
    <div className="space-y-6">
      {canRequest && (
        <div className="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/40 p-5">
          <p className="flex items-center gap-2 text-sm font-black text-orange-800">
            <Zap className="h-4 w-4" /> {pick("New expedite request", "Permohonan percepatan baharu")}
          </p>
          {eligible.length === 0 ? (
            <p className="text-sm text-slate-500">
              {pick("No Sales Orders are waiting for delivery right now.", "Tiada Pesanan Jualan yang menunggu penghantaran sekarang.")}
            </p>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
                <select value={soId} onChange={e => setSoId(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                  <option value="">{pick("Choose Sales Order…", "Pilih Pesanan Jualan…")}</option>
                  {eligible.map(e => (
                    <option key={e.salesOrderId} value={e.salesOrderId}>{e.label}</option>
                  ))}
                </select>
                <input type="date" value={neededBy} onChange={e => setNeededBy(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label={pick("Needed by", "Diperlukan sebelum")} />
              </div>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                rows={2}
                placeholder={pick("Why is it urgent? e.g. customer event on Saturday, stock-out at outlet…", "Mengapa segera? cth. acara pelanggan pada Sabtu, stok habis di cawangan…")}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={pending || !soId || note.trim().length < 5}
                  onClick={() =>
                    run(async () => {
                      const res = await createExpediteRequest({ salesOrderId: soId, neededBy: neededBy || null, urgencyNote: note })
                      if (res.success) { setSoId(""); setNote(""); setNeededBy("") }
                      return res
                    }, pick("Request sent to SOD", "Permohonan dihantar kepada SOD"))
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} {pick("Send request", "Hantar permohonan")}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {message && <p className={`text-sm font-semibold ${message.error ? "text-red-600" : "text-emerald-700"}`}>{message.text}</p>}

      <div className="flex gap-2">
        {(["OPEN", "ALL"] as const).map(f => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1 text-xs font-black ${filter === f ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
            {f === "OPEN" ? pick("Needs attention", "Perlu tindakan") : pick("All requests", "Semua permohonan")}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {pick("No expedite requests.", "Tiada permohonan percepatan.")}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(r => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-black text-slate-900">
                    {r.referenceNo} <span className="font-sans font-semibold text-slate-400">·</span> {r.soNo}
                  </p>
                  <p className="text-sm font-semibold text-slate-700">{r.customerName}</p>
                  <p className="text-xs text-slate-500">
                    {[r.logNo, r.poNumber && `PO ${r.poNumber}`, r.invoiceNo && `INV ${r.invoiceNo}`, tStatus(r.soStatus), tStatus(r.paymentStatus)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${STATUS_CLASS[r.status] || ""}`}>{expediteStatusLabel(r.status, pick)}</span>
              </div>
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{r.urgencyNote}</p>
              <p className="mt-1 text-xs text-slate-500">
                {pick("Requested by", "Dimohon oleh")} {r.requestedBy || "-"} · {formatDateTime(r.createdAt, false)}
                {r.neededBy ? ` · ${pick("needed by", "diperlukan sebelum")} ${formatDate(r.neededBy)}` : ""}
              </p>
              {r.decidedBy && (
                <p className="mt-1 text-xs text-slate-600">
                  {pick("SOD decision by", "Keputusan SOD oleh")} {r.decidedBy} · {formatDateTime(r.decidedAt, false)}
                  {r.decisionNote ? ` — ${r.decisionNote}` : ""}
                </p>
              )}

              {(canDecide || ((r.requestedById === currentUserId || canCancelAll) && r.status === "PENDING")) && r.status !== "CANCELLED" && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  {canDecide && (
                    <>
                      <input
                        value={decisionNotes[r.id] || ""}
                        onChange={e => setDecisionNotes(n => ({ ...n, [r.id]: e.target.value }))}
                        placeholder={pick("Note to BD (optional)", "Nota kepada BD (pilihan)")}
                        className="min-w-[200px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                      />
                      <button type="button" disabled={pending} onClick={() => run(() => decideExpediteRequest(r.id, "APPROVED", decisionNotes[r.id]), pick("Approved", "Diluluskan"))} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {pick("Approve", "Lulus")}
                      </button>
                      <button type="button" disabled={pending} onClick={() => run(() => decideExpediteRequest(r.id, "QC_HOLD", decisionNotes[r.id]), pick("Marked QC Hold", "Ditanda Tahanan QC"))} className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-black text-orange-700 hover:bg-orange-100 disabled:opacity-50">
                        <PauseCircle className="h-3.5 w-3.5" /> {pick("QC Hold", "Tahanan QC")}
                      </button>
                      <button type="button" disabled={pending} onClick={() => run(() => decideExpediteRequest(r.id, "PAYMENT_HOLD", decisionNotes[r.id]), pick("Marked Payment Hold", "Ditanda Tahanan Bayaran"))} className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-black text-red-700 hover:bg-red-100 disabled:opacity-50">
                        <Wallet className="h-3.5 w-3.5" /> {pick("Payment Hold", "Tahanan Bayaran")}
                      </button>
                    </>
                  )}
                  {(r.requestedById === currentUserId || canCancelAll) && r.status === "PENDING" && (
                    <button type="button" disabled={pending} onClick={() => run(() => cancelExpediteRequest(r.id), pick("Request cancelled", "Permohonan dibatalkan"))} className="ml-auto inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                      <XCircle className="h-3.5 w-3.5" /> {pick("Cancel", "Batal")}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
