"use client"

import { useState } from "react"
import { Loader2, Mail, Save, Send } from "lucide-react"
import { sendTestEmail, updateEmailSettings } from "@/app/actions/settings"
import { useI18n } from "@/components/i18n/I18nProvider"

const inputClass =
  "w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200/80 rounded-lg text-sm outline-none transition-all duration-200 focus:bg-white focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950 text-zinc-800"
const labelClass = "block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5"

export function EmailSettingsForm({ settingsMap }: { settingsMap: Record<string, string> }) {
  const { pick } = useI18n()
  const [status, setStatus] = useState<{ text: string; isError: boolean } | null>(null)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const keySet = settingsMap["RESEND_API_KEY_SET"] === "1"

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setStatus(null)
    const form = e.currentTarget
    const res = await updateEmailSettings(new FormData(form))
    setSaving(false)
    if (res.success) (form.elements.namedItem("RESEND_API_KEY") as HTMLInputElement).value = ""
    setStatus(res.success ? { text: pick("Email settings saved.", "Tetapan e-mel disimpan."), isError: false } : { text: res.error || "Error", isError: true })
  }

  async function test() {
    setTesting(true)
    setStatus(null)
    const res = await sendTestEmail()
    setTesting(false)
    setStatus(
      res.success
        ? { text: pick(`Test email sent to ${res.to}.`, `E-mel ujian dihantar ke ${res.to}.`), isError: false }
        : { text: res.error || "Error", isError: true },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-6 max-w-xl">
      <div>
        <label className={labelClass}>{pick("Finance team emails (Sales Order invoices)", "E-mel pasukan Kewangan (invois Pesanan Jualan)")}</label>
        <textarea
          name="SO_FINANCE_EMAILS"
          rows={3}
          defaultValue={settingsMap["SO_FINANCE_EMAILS"] || ""}
          placeholder="finance@company.com, accounts@company.com"
          className={inputClass}
        />
        <p className="text-xs text-zinc-400 mt-1.5">
          {pick(
            "Separate with commas. Users with the \"SO Finance (Invoice & Receipt)\" module also receive the email automatically.",
            "Pisahkan dengan koma. Pengguna dengan modul \"SO Finance (Invoice & Receipt)\" juga menerima e-mel secara automatik.",
          )}
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 p-4 space-y-4">
        <p className="flex items-center gap-2 text-sm font-bold text-zinc-800">
          <Mail className="h-4 w-4 text-indigo-600" /> Resend
          <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-black ${keySet ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
            {keySet ? pick("API key saved", "Kunci API disimpan") : pick("Not configured", "Belum dikonfigurasi")}
          </span>
        </p>
        <div>
          <label className={labelClass}>{pick("Sender (From)", "Pengirim (Daripada)")}</label>
          <input name="RESEND_FROM_EMAIL" defaultValue={settingsMap["RESEND_FROM_EMAIL"] || ""} placeholder="AIO System <noreply@yourdomain.com>" className={inputClass} />
          <p className="text-xs text-zinc-400 mt-1.5">
            {pick("The domain must be verified in your Resend dashboard.", "Domain mesti disahkan dalam papan pemuka Resend anda.")}
          </p>
        </div>
        <div>
          <label className={labelClass}>{pick("API key", "Kunci API")}</label>
          <input
            name="RESEND_API_KEY"
            type="password"
            autoComplete="off"
            placeholder={keySet ? pick("•••••• (leave blank to keep current key)", "•••••• (biarkan kosong untuk kekalkan kunci semasa)") : "re_..."}
            className={inputClass}
          />
          {keySet && (
            <label className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
              <input type="checkbox" name="CLEAR_RESEND_API_KEY" /> {pick("Remove saved key", "Buang kunci yang disimpan")}
            </label>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm px-4.5 py-2.5 rounded-lg text-sm font-bold flex items-center disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} {pick("Save email settings", "Simpan tetapan e-mel")}
        </button>
        <button
          type="button"
          onClick={test}
          disabled={testing}
          className="border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 px-4.5 py-2.5 rounded-lg text-sm font-bold flex items-center disabled:opacity-50"
        >
          {testing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} {pick("Send test email to me", "Hantar e-mel ujian kepada saya")}
        </button>
      </div>
      {status && <p className={`text-sm font-semibold ${status.isError ? "text-red-500" : "text-emerald-600"}`}>{status.text}</p>}
    </form>
  )
}
