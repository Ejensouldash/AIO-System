export const dynamic = "force-dynamic"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { AlertOctagon, Plus } from "lucide-react"
import Link from "next/link"
import { RestockButton } from "@/components/forms/RestockButton"
import { getServerI18n } from "@/lib/i18n/server"

function formatSKU(sku: string) {
  if (!sku) return sku;
  return sku.replace('p800_', '800ml x ').replace('p425_', '425ml x ').toUpperCase();
}

export default async function QuarantinePage() {
  const session = await auth()
  if (!session) redirect("/login")
  const { pick, tStatus, formatDate } = await getServerI18n()

  const returns = await prisma.goodsReturnNote.findMany({
    orderBy: { loggedAt: 'desc' },
    include: {
      distributionOrder: true
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-red-50 border-l-4 border-red-600 p-4 rounded-r-lg">
        <div>
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center text-red-900">
            <AlertOctagon className="w-5 h-5 mr-2 text-red-600" />
            {pick("Quarantine Area (Reverse Logistics)", "Kawasan Kuarantin (Logistik Pulangan)")}
          </h2>
          <p className="text-sm font-bold text-red-700 mt-1">{pick("Returned goods are strictly quarantined and do not restock automatically.", "Barangan yang dipulangkan dikuarantin secara ketat dan tidak dimasukkan semula ke stok secara automatik.")}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-[4px_4px_0px_0px_rgba(220,38,38,1)] border-2 border-red-600 overflow-hidden">
        <table className="min-w-full divide-y divide-red-200 table-fixed">
          <thead className="bg-red-50">
            <tr>
              <th scope="col" className="px-6 py-4 text-left text-xs font-black text-red-800 uppercase tracking-wider">{pick("DO Reference", "Rujukan DO")}</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-black text-red-800 uppercase tracking-wider">{pick("Date Logged", "Tarikh Direkod")}</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-black text-red-800 uppercase tracking-wider">{pick("SKU / Batch", "SKU / Batch")}</th>
              <th scope="col" className="px-6 py-4 text-center text-xs font-black text-red-800 uppercase tracking-wider">{pick("Qty Returned", "Kuantiti Dipulangkan")}</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-black text-red-800 uppercase tracking-wider">{pick("Reason", "Sebab")}</th>
              <th scope="col" className="px-6 py-4 text-center text-xs font-black text-red-800 uppercase tracking-wider">{pick("Status", "Status")}</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-red-100">
            {returns.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-sm font-medium text-gray-500">
                  {pick("No returned goods in quarantine.", "Tiada barangan pulangan dalam kuarantin.")}
                </td>
              </tr>
            ) : (
              returns.map((ret) => (
                <tr key={ret.id} className={`hover:bg-red-50/50 ${ret.status === "RESTOCKED" ? 'opacity-60 bg-gray-50' : ''}`}>
                  <td className="px-6 py-4 whitespace-nowrap font-black text-blue-700">
                    <Link href={`/forms/warehouse/distribution/${ret.distributionOrderId}/pod`} className="hover:underline">
                      {ret.distributionOrder.doNumber}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-600">
                    {formatDate(ret.loggedAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-black text-gray-900">{formatSKU(ret.sku)}</p>
                    <p className="text-[10px] font-bold text-gray-500 uppercase">{ret.batchNumber}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-lg font-black text-red-600">
                    {ret.qtyReturned}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-600">
                    {tStatus(ret.reason)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex flex-col items-center justify-center">
                      <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-black uppercase rounded border ${ret.status === 'RESTOCKED' ? 'border-emerald-500 bg-emerald-100 text-emerald-800' : 'border-red-500 bg-red-100 text-red-800 animate-pulse'}`}>
                        {tStatus(ret.status)}
                      </span>
                      {ret.status === "QUARANTINE" && (
                        <RestockButton returnId={ret.id} userName={session.user?.name || pick("Warehouse Staff", "Staf Gudang")} />
                      )}
                      {ret.status === "RESTOCKED" && ret.restockedAt && (
                        <span className="text-[10px] font-bold text-emerald-600 mt-1">
                          {pick("by", "oleh")} {ret.restockedBy} {pick("on", "pada")} {formatDate(ret.restockedAt)}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
