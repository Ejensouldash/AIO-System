"use client"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { processGoodsReturn } from "@/app/actions/warehouse"
import { Loader2, AlertTriangle, Save } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

export function ReturnForm({ doOrder, userId }: { doOrder: any, userId: string }) {
  const { pick } = useI18n()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      sku: "",
      batchNumber: "",
      qtyReturned: 1,
      reason: "DAMAGE"
    }
  })

  const watchSku = watch("sku")
  
  // Filter batches based on selected SKU
  const availableBatchesForSku = watchSku ? doOrder.items.filter((item: any) => item.sku === watchSku) : []

  // Get max allowed return based on selected batch
  const watchBatch = watch("batchNumber")
  const selectedItem = availableBatchesForSku.find((i: any) => i.batchNumber === watchBatch)
  const maxAllowed = selectedItem ? selectedItem.qtySent : 0

  const onSubmit = async (data: any) => {
    setLoading(true)
    const result = await processGoodsReturn(doOrder.id, data.sku, data.batchNumber, Number(data.qtyReturned), data.reason)
    if (result.success) {
      alert(pick("Return / Damage logged successfully!", "Pulangan / Kerosakan berjaya direkodkan!"))
      window.location.href = "/forms/warehouse/quarantine"
    } else {
      alert(pick("Error logging return: ", "Ralat merekod pulangan: ") + result.error)
      setLoading(false)
    }
  }

  // Unique SKUs sent in this DO
  const uniqueSkus = Array.from(new Set(doOrder.items.map((item: any) => item.sku))) as string[]

  const labels: Record<string, string> = {
    "LWI_500_24": "LWI BLUE 500ML X 24",
    "p425_24": "BUBBLES O2 425 ML x 24",
    "p425_6": "BUBBLES O2 425 ML x 6",
    "p800_12": "BUBBLES O2 800 ML x 12",
    "p800_20": "BUBBLES O2 800 ML x 20",
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-6">
      
      <div className="bg-gray-100 p-4 border-2 border-gray-200 rounded">
        <h3 className="font-black mb-2 uppercase text-gray-700 text-sm">{pick("DO Information", "Maklumat DO")}</h3>
        <div className="grid grid-cols-2 gap-4 text-sm font-bold">
          <p>{pick("DO NUMBER:", "NOMBOR DO:")} <span className="text-blue-700">{doOrder.doNumber}</span></p>
          <p>{pick("DESTINATION:", "DESTINASI:")} {doOrder.destination}</p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-black uppercase tracking-wider mb-2">{pick("Select Item to Return", "Pilih Item untuk Dipulangkan")}</label>
        <select {...register("sku", { required: true })} className="w-full border-2 border-black p-3 font-bold focus:outline-none focus:ring-2 focus:ring-black rounded">
          <option value="">{pick("-- Choose Item --", "-- Pilih Item --")}</option>
          {uniqueSkus.map(sku => (
            <option key={sku} value={sku}>{labels[sku] || sku}</option>
          ))}
        </select>
      </div>

      {watchSku && (
        <div>
          <label className="block text-xs font-black uppercase tracking-wider mb-2">{pick("Select Affected Batch", "Pilih Batch Terlibat")}</label>
          <select {...register("batchNumber", { required: true })} className="w-full border-2 border-black p-3 font-bold focus:outline-none focus:ring-2 focus:ring-black rounded">
            <option value="">{pick("-- Choose Batch --", "-- Pilih Batch --")}</option>
            {availableBatchesForSku.map((item: any) => (
              <option key={item.id} value={item.batchNumber}>
                {pick(`Batch: ${item.batchNumber} (Sent: ${item.qtySent})`, `Batch: ${item.batchNumber} (Dihantar: ${item.qtySent})`)}
              </option>
            ))}
          </select>
        </div>
      )}

      {watchBatch && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider mb-2">{pick("Quantity Returned", "Kuantiti Dipulangkan")}</label>
            <input 
              type="number" 
              min="1" 
              max={maxAllowed}
              {...register("qtyReturned", { required: true, min: 1, max: maxAllowed })} 
              className="w-full border-2 border-black p-3 font-bold focus:outline-none focus:ring-2 focus:ring-black rounded"
            />
            <p className="text-xs font-bold text-gray-500 mt-1">{pick("Max allowed:", "Maksimum dibenarkan:")} {maxAllowed}</p>
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-wider mb-2">{pick("Reason", "Sebab")}</label>
            <select {...register("reason", { required: true })} className="w-full border-2 border-black p-3 font-bold focus:outline-none focus:ring-2 focus:ring-black rounded">
              <option value="DAMAGE">{pick("Damaged Goods", "Barangan Rosak")}</option>
              <option value="DELIVERY_FAIL">{pick("Delivery Failed / Rejected", "Penghantaran Gagal / Ditolak")}</option>
              <option value="WRONG_PO">{pick("Wrong Purchase Order", "Pesanan Belian (PO) Salah")}</option>
            </select>
          </div>
        </div>
      )}

      <button 
        type="submit" 
        disabled={loading || !watchBatch}
        className="w-full mt-4 flex items-center justify-center bg-red-600 hover:bg-red-700 text-white font-black py-4 px-6 text-lg tracking-wide uppercase transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-y-[4px] hover:translate-x-[4px] rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? <Loader2 className="w-6 h-6 mr-2 animate-spin" /> : <AlertTriangle className="w-6 h-6 mr-2" />}
        {loading ? pick("Processing...", "Sedang memproses...") : pick("Log Quarantine / Return", "Rekod Kuarantin / Pulangan")}
      </button>

    </form>
  )
}
