"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, FileUp, Loader2, UploadCloud, X } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

type Result = { fileName: string; ok: boolean; message: string }

export function SubmitPoClient() {
  const { pick } = useI18n()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [dragOver, setDragOver] = useState(false)

  function addFiles(list: FileList | null) {
    if (!list) return
    const pdfs = Array.from(list).filter(f => f.name.toLowerCase().endsWith(".pdf"))
    setFiles(prev => [...prev, ...pdfs.filter(p => !prev.some(x => x.name === p.name && x.size === p.size))])
  }

  async function submit() {
    if (files.length === 0) return
    setBusy(true)
    setResults([])
    const out: Result[] = []
    for (const file of files) {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("note", note)
      try {
        const res = await fetch("/api/business-development/po-submit", { method: "POST", body: fd })
        const data = await res.json().catch(() => ({}))
        out.push(
          res.ok
            ? { fileName: file.name, ok: true, message: pick(`Submitted as ${data.logNo}`, `Dihantar sebagai ${data.logNo}`) }
            : { fileName: file.name, ok: false, message: data.error || pick("Upload failed.", "Muat naik gagal.") },
        )
      } catch {
        out.push({ fileName: file.name, ok: false, message: pick("Network error.", "Ralat rangkaian.") })
      }
      setResults([...out])
    }
    setBusy(false)
    setFiles(prev => prev.filter(f => !out.some(r => r.ok && r.fileName === f.name)))
    if (out.some(r => r.ok)) {
      setNote("")
      router.refresh()
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${dragOver ? "border-teal-500 bg-teal-50" : "border-slate-300 hover:border-teal-400 hover:bg-slate-50"}`}
      >
        <UploadCloud className="mb-2 h-9 w-9 text-teal-600" />
        <p className="text-sm font-bold text-slate-800">{pick("Drop PO PDF files here, or click to choose", "Letak fail PDF PO di sini, atau klik untuk pilih")}</p>
        <p className="mt-1 text-xs text-slate-500">{pick("PDF only, up to 20 MB each. One PO per file.", "PDF sahaja, sehingga 20 MB setiap satu. Satu PO bagi setiap fail.")}</p>
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = "" }} />
      </div>

      {files.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {files.map(f => (
            <li key={f.name + f.size} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="flex items-center gap-2 truncate font-semibold text-slate-700">
                <FileUp className="h-4 w-4 shrink-0 text-teal-600" /> {f.name}
                <span className="text-xs font-normal text-slate-400">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
              </span>
              <button type="button" disabled={busy} onClick={() => setFiles(prev => prev.filter(x => x !== f))} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">{pick("Note to Sales Order team (optional)", "Nota kepada pasukan Pesanan Jualan (pilihan)")}</label>
        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={2}
          placeholder={pick("e.g. urgent delivery before Friday, new outlet, special pricing…", "cth. penghantaran segera sebelum Jumaat, cawangan baru, harga khas…")}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
        />
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={submit}
          disabled={busy || files.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
          {pick(`Submit ${files.length || ""} PO`, `Hantar ${files.length || ""} PO`)}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="space-y-1.5">
          {results.map(r => (
            <li key={r.fileName} className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${r.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <X className="mt-0.5 h-4 w-4 shrink-0" />}
              <span><b>{r.fileName}</b> — {r.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
