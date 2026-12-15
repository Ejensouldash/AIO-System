"use client"

import { useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, FileText, Loader2, Trash2, Upload } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"
import { BD_DOCUMENT_CATEGORIES, bdDocumentCategoryLabel } from "@/lib/business-development/documents"

type Doc = {
  id: string
  category: string
  title: string
  documentNumber: string | null
  documentDate: string | null
  fileName: string
  fileSize: number
  remarks: string | null
  uploadedById: string
  uploadedBy: string | null
  createdAt: string
}

const input = "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white"

export function CustomerFolderClient({
  customerId,
  documents,
  canDeleteAll,
  currentUserId,
}: {
  customerId: string
  documents: Doc[]
  canDeleteAll: boolean
  currentUserId: string
}) {
  const { pick, formatDate } = useI18n()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>("ALL")

  const grouped = useMemo(() => {
    const list = filter === "ALL" ? documents : documents.filter(d => d.category === filter)
    return list
  }, [documents, filter])

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/business-development/customers/${customerId}/documents`, { method: "POST", body: new FormData(e.currentTarget) })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setError(data.error || pick("Upload failed.", "Muat naik gagal."))
    formRef.current?.reset()
    router.refresh()
  }

  async function remove(doc: Doc) {
    if (!confirm(pick(`Delete "${doc.fileName}"? This cannot be undone.`, `Padam "${doc.fileName}"? Tindakan ini tidak boleh dibatalkan.`))) return
    const res = await fetch(`/api/business-development/documents/${doc.id}`, { method: "DELETE" })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return alert(data.error || "Error")
    }
    router.refresh()
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <form ref={formRef} onSubmit={upload} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="flex items-center gap-2 text-sm font-black text-slate-800"><Upload className="h-4 w-4 text-teal-600" /> {pick("Add document", "Tambah dokumen")}</p>
        <select name="category" className={input} defaultValue="REGISTRATION">
          {BD_DOCUMENT_CATEGORIES.map(c => <option key={c} value={c}>{bdDocumentCategoryLabel(c, pick)}</option>)}
        </select>
        <input name="title" placeholder={pick("Title (optional)", "Tajuk (pilihan)")} className={input} />
        <div className="grid grid-cols-2 gap-2">
          <input name="documentNumber" placeholder={pick("Document no.", "No. dokumen")} className={input} />
          <input name="documentDate" type="date" className={input} aria-label={pick("Document date", "Tarikh dokumen")} />
        </div>
        <textarea name="remarks" rows={2} placeholder={pick("Remarks (optional)", "Catatan (pilihan)")} className={input} />
        <input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.docx" className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-bold file:text-teal-700" />
        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {pick("Upload", "Muat naik")}
        </button>
      </form>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setFilter("ALL")} className={`rounded-full border px-3 py-1 text-xs font-black ${filter === "ALL" ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
            {pick("All", "Semua")} ({documents.length})
          </button>
          {BD_DOCUMENT_CATEGORIES.filter(c => documents.some(d => d.category === c)).map(c => (
            <button key={c} type="button" onClick={() => setFilter(c)} className={`rounded-full border px-3 py-1 text-xs font-black ${filter === c ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
              {bdDocumentCategoryLabel(c, pick)} ({documents.filter(d => d.category === c).length})
            </button>
          ))}
        </div>
        {grouped.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            {pick("No documents in this folder yet.", "Belum ada dokumen dalam folder ini.")}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
            {grouped.map(d => (
              <li key={d.id} className="flex items-start gap-3 px-4 py-3">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{d.title}</p>
                  <p className="text-xs text-slate-500">
                    {[bdDocumentCategoryLabel(d.category, pick), d.documentNumber, d.documentDate && formatDate(d.documentDate), `${(d.fileSize / 1024).toFixed(0)} KB`].filter(Boolean).join(" · ")}
                  </p>
                  {d.remarks && <p className="mt-0.5 text-xs text-slate-600">{d.remarks}</p>}
                  <p className="text-[11px] text-slate-400">{d.uploadedBy || "-"} · {formatDate(d.createdAt)}</p>
                </div>
                <a href={`/api/business-development/documents/${d.id}`} target="_blank" rel="noreferrer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700" title={pick("View", "Lihat")}>
                  <Eye className="h-4 w-4" />
                </a>
                {(d.uploadedById === currentUserId || canDeleteAll) && (
                  <button type="button" onClick={() => remove(d)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title={pick("Delete", "Padam")}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
