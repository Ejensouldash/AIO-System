"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, FileSpreadsheet, Hash, Loader2, Search, ShoppingCart } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

type Customer = { id: string; customerCode: string; legalName: string }

export function CreditCaseSalesOrderPanel({
  caseId,
  caseNo,
  logNo,
  intakeId,
  approved,
  canCreate,
  salesOrder,
}: {
  caseId: string
  caseNo: string | null
  logNo: string | null
  intakeId: string | null
  approved: boolean
  canCreate: boolean
  salesOrder: { id: string; internalSoNo: string; status: string } | null
}) {
  const { pick, tStatus } = useI18n()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [needCustomer, setNeedCustomer] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Customer[]>([])
  const [customer, setCustomer] = useState<Customer | null>(null)

  useEffect(() => {
    if (!needCustomer || customer || query.trim().length < 2) {
      setResults([])
      return
    }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/sales-ordering/customers?q=${encodeURIComponent(query.trim())}`)
      const data = await res.json().catch(() => ({}))
      setResults(res.ok ? (data.customers || []).slice(0, 8) : [])
    }, 250)
    return () => clearTimeout(timer)
  }, [query, needCustomer, customer])

  async function createSo() {
    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/sales-ordering/credit-check/${caseId}/create-so`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: customer?.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.code === "CUSTOMER_REQUIRED") setNeedCustomer(true)
        throw new Error(data.error || pick("Failed to create Sales Order.", "Gagal mencipta Pesanan Jualan."))
      }
      router.push(`/forms/sales-ordering/orders/${data.salesOrder.salesOrderId}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : pick("Failed to create Sales Order.", "Gagal mencipta Pesanan Jualan."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs font-black">
          <Hash className="h-4 w-4 text-slate-400" />
          {logNo && (
            intakeId ? (
              <Link href={`/forms/sales-ordering/intake/${intakeId}`} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-slate-700 hover:bg-slate-100">
                {logNo}
              </Link>
            ) : (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-slate-700">{logNo}</span>
            )
          )}
          {logNo && <ArrowRight className="h-3.5 w-3.5 text-slate-300" />}
          <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 font-mono text-cyan-800">{caseNo || pick("PO-SOA Check", "Semakan PO-SOA")}</span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
          {salesOrder ? (
            <Link href={`/forms/sales-ordering/orders/${salesOrder.id}`} className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-emerald-800 hover:bg-emerald-100">
              {salesOrder.internalSoNo} · {tStatus(salesOrder.status)}
            </Link>
          ) : (
            <span className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-slate-400">
              {approved ? pick("Sales Order not created", "Pesanan Jualan belum dicipta") : pick("SO created after approval", "SO dicipta selepas kelulusan")}
            </span>
          )}
        </div>

        {salesOrder ? (
          <Link
            href={`/forms/sales-ordering/orders/${salesOrder.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white hover:bg-emerald-500"
          >
            <FileSpreadsheet className="h-4 w-4" /> {pick("Open Sales Order", "Buka Pesanan Jualan")}
          </Link>
        ) : approved && canCreate ? (
          <button
            type="button"
            onClick={createSo}
            disabled={busy || (needCustomer && !customer)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white hover:bg-emerald-500 disabled:bg-slate-300"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
            {pick("Create Sales Order", "Cipta Pesanan Jualan")}
          </button>
        ) : null}
      </div>

      {needCustomer && !salesOrder && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-black text-amber-900">
            {pick("Select the customer for this Sales Order:", "Pilih pelanggan untuk Pesanan Jualan ini:")}
          </p>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={customer ? `${customer.customerCode} - ${customer.legalName}` : query}
              onChange={e => {
                setCustomer(null)
                setQuery(e.target.value)
              }}
              placeholder={pick("Search customer code or name…", "Cari kod atau nama pelanggan…")}
              className="w-full rounded-lg border border-amber-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:ring-1 focus:ring-amber-400"
            />
            {results.length > 0 && (
              <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                {results.map(c => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomer(c)
                        setResults([])
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="font-mono font-black text-slate-700">{c.customerCode}</span> · {c.legalName}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p>}
    </section>
  )
}
