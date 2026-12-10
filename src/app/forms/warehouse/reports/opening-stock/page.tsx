"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { getOpeningStocks, setOpeningStock } from "@/app/actions/warehouse-reports"
import { SessionProvider } from "next-auth/react"
import { useI18n } from "@/components/i18n/I18nProvider"

export default function Page() {
  return (
    <SessionProvider>
      <OpeningStockPage />
    </SessionProvider>
  )
}
function formatSKU(sku: string) {
  if (!sku) return sku;
  return sku.replace('p800_', '800ml x ').replace('p425_', '425ml x ').toUpperCase();
}

function OpeningStockPage() {
  const { pick, formatDate, formatTime } = useI18n()
  const { data: session } = useSession()
  const [stocks, setStocks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState("")
  const [messageError, setMessageError] = useState(false)
  const [editMode, setEditMode] = useState(false)

  // Form State
  const [batchNumber, setBatchNumber] = useState("")
  const [sku, setSku] = useState("p800_12") // Default
  const [openingQty, setOpeningQty] = useState("")
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    fetchStocks()
  }, [])

  async function fetchStocks() {
    setLoading(true)
    const res = await getOpeningStocks()
    if (res.success && res.data) setStocks(res.data)
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!session?.user?.id) return

    setSubmitting(true)
    setMessage("")

    const res = await setOpeningStock({
      batchNumber,
      sku,
      openingQty: parseInt(openingQty),
      month,
      year,
      userId: session.user.id,
      mode: editMode ? "set" : "add"
    })

    if (res.success) {
      setMessageError(false)
      setMessage(editMode ? pick("Opening stock updated successfully!", "Stok permulaan berjaya dikemas kini!") : pick("Opening stock set successfully!", "Stok permulaan berjaya ditetapkan!"))
      setBatchNumber("")
      setOpeningQty("")
      setEditMode(false)
      fetchStocks()
    } else {
      setMessageError(true)
      setMessage(editMode ? pick("Failed to update opening stock.", "Gagal mengemas kini stok permulaan.") : pick("Failed to set opening stock.", "Gagal menetapkan stok permulaan."))
    }
    setSubmitting(false)
  }

  const handleEdit = (stock: any) => {
    setBatchNumber(stock.batchNumber)
    setSku(stock.sku)
    setOpeningQty(stock.openingQty.toString())
    setMonth(stock.month)
    setYear(stock.year)
    setEditMode(true)
    setMessage("")
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setBatchNumber("")
    setOpeningQty("")
    setEditMode(false)
    setMessage("")
  }

  const isSuperadmin = session?.user?.role === "SUPERADMIN" || session?.user?.role === "ADMIN" || session?.user?.email === "dina@bubbleso2.com"

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-black uppercase">{pick("System Initialization", "Permulaan Sistem")}</h2>
        <p className="text-sm text-gray-500 font-bold">{pick("Set the opening stock for the very first month of system deployment.", "Tetapkan stok permulaan bagi bulan pertama penggunaan sistem.")}</p>
      </div>

      {!isSuperadmin ? (
        <div className="bg-red-50 text-red-700 p-4 rounded-md font-bold border border-red-200">
          {pick("Only Superadmin, Admin, or authorized personnel can set opening stocks.", "Hanya Pentadbir Utama, Pentadbir, atau pegawai bertauliah boleh menetapkan stok permulaan.")}
        </div>
      ) : (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="font-bold text-lg mb-4 uppercase">{pick("Set Opening Stock", "Tetapkan Stok Permulaan")}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{pick("Batch Number", "Nombor Batch")}</label>
              <input required type="text" value={batchNumber} onChange={e => setBatchNumber(e.target.value.toUpperCase())} className="w-full border-2 border-gray-300 p-2 font-bold focus:border-emerald-500 outline-none uppercase" placeholder={pick("e.g. 010626-01", "cth. 010626-01")} />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">SKU</label>
              <select value={sku} onChange={e => setSku(e.target.value)} className="w-full border-2 border-gray-300 p-2 font-bold focus:border-emerald-500 outline-none">
                <option value="p425_24">425ML X 24</option>
                <option value="p425_6">425ML X 6</option>
                <option value="p800_12">800ML X 12</option>
                <option value="p800_20">800ML X 20</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{pick("Opening Qty (Box)", "Kuantiti Permulaan (Kotak)")}</label>
              <input required type="number" min="0" value={openingQty} onChange={e => setOpeningQty(e.target.value)} className="w-full border-2 border-gray-300 p-2 font-bold focus:border-emerald-500 outline-none" />
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{pick("Month", "Bulan")}</label>
                <input required type="number" min="1" max="12" value={month} onChange={e => setMonth(parseInt(e.target.value))} className="w-full border-2 border-gray-300 p-2 font-bold focus:border-emerald-500 outline-none" />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{pick("Year", "Tahun")}</label>
                <input required type="number" min="2020" value={year} onChange={e => setYear(parseInt(e.target.value))} className="w-full border-2 border-gray-300 p-2 font-bold focus:border-emerald-500 outline-none" />
              </div>
            </div>

            <div className="md:col-span-2 pt-2 flex gap-2">
              <button type="submit" disabled={submitting} className={`flex-1 text-white font-bold uppercase py-3 transition-colors disabled:opacity-50 ${editMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                {submitting ? pick("Saving...", "Menyimpan...") : (editMode ? pick("Update Opening Stock", "Kemas Kini Stok Permulaan") : pick("Set Opening Stock", "Tetapkan Stok Permulaan"))}
              </button>
              {editMode && (
                <button type="button" onClick={handleCancelEdit} className="px-6 bg-gray-200 text-gray-700 font-bold uppercase py-3 hover:bg-gray-300 transition-colors">
                  {pick("Cancel", "Batal")}
                </button>
              )}
            </div>
            {message && <div className="md:col-span-2"><p className={`text-sm font-bold text-center ${messageError ? 'text-red-600' : 'text-emerald-600'}`}>{message}</p></div>}
          </form>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="font-bold text-lg mb-4 uppercase">{pick("Existing Opening Stocks", "Stok Permulaan Sedia Ada")}</h3>
        {loading ? (
          <p className="text-gray-500 italic">{pick("Loading...", "Memuatkan...")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-2 text-left">{pick("Period", "Tempoh")}</th>
                  <th className="border border-gray-300 p-2 text-left">{pick("Batch Number", "Nombor Batch")}</th>
                  <th className="border border-gray-300 p-2 text-left">SKU</th>
                  <th className="border border-gray-300 p-2 text-right">{pick("Opening Qty", "Kuantiti Permulaan")}</th>
                  <th className="border border-gray-300 p-2 text-left">{pick("Date Configured", "Tarikh Dikonfigurasi")}</th>
                  <th className="border border-gray-300 p-2 text-left">{pick("Set By", "Ditetapkan Oleh")}</th>
                  <th className="border border-gray-300 p-2 text-center w-24">{pick("Action", "Tindakan")}</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map(stock => (
                  <tr key={stock.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 p-2">{stock.month}/{stock.year}</td>
                    <td className="border border-gray-300 p-2 font-bold uppercase">{stock.batchNumber}</td>
                    <td className="border border-gray-300 p-2">{formatSKU(stock.sku)}</td>
                    <td className="border border-gray-300 p-2 text-right font-bold text-emerald-700">{stock.openingQty}</td>
                    <td className="border border-gray-300 p-2 text-xs text-gray-600">
                      {stock.createdAt ? (
                        <>
                          {formatDate(stock.createdAt)} <br/>
                          {formatTime(stock.createdAt, false)}
                        </>
                      ) : '-'}
                    </td>
                    <td className="border border-gray-300 p-2">{stock.setBy?.name || pick("Unknown", "Tidak Diketahui")}</td>
                    <td className="border border-gray-300 p-2 text-center">
                      <button 
                        onClick={() => handleEdit(stock)}
                        className="text-xs font-bold uppercase bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200 transition-colors"
                      >
                        {pick("Edit", "Sunting")}
                      </button>
                    </td>
                  </tr>
                ))}
                {stocks.length === 0 && (
                  <tr><td colSpan={7} className="border border-gray-300 p-4 text-center text-gray-500 italic">{pick("No opening stocks configured yet.", "Belum ada stok permulaan ditetapkan.")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
