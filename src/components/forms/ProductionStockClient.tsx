"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { Search, ArrowUpDown, Download, PackageOpen, CheckSquare, Square, Pencil, Trash2, Loader2 } from "lucide-react"
import * as XLSX from "xlsx"
import { deleteTransferInItem, bulkDeleteTransferInItems } from "@/app/actions/transferIn"
import { useI18n } from "@/components/i18n/I18nProvider"

type StockItem = {
  batchNo: string
  bags: number
  mult: number
  category: string
  doNumber?: string
  transferInId?: string
  labelType?: string
}

export function ProductionStockClient({ initialData, hasAdminAccess }: { initialData: StockItem[], hasAdminAccess?: boolean }) {
  const { pick } = useI18n()
  const [search, setSearch] = useState("")
  const [sortField, setSortField] = useState<keyof StockItem>("category")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15

  const [selectedItems, setSelectedItems] = useState<{batchNo: string, doNumber: string}[]>([])
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null)
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)

  // Filter out zero/negative balances and apply search
  const filteredData = useMemo(() => {
    return initialData.filter(item => {
      // Must have > 0 stock
      if (item.bags <= 0) return false
      
      const searchLower = search.toLowerCase()
      return (
        item.batchNo.toLowerCase().includes(searchLower) ||
        item.category.toLowerCase().includes(searchLower)
      )
    })
  }, [initialData, search])

  // Sort
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      let aVal = a[sortField] ?? ""
      let bVal = b[sortField] ?? ""

      if (sortField === "bags") {
        aVal = (aVal as number) * a.mult
        bVal = (bVal as number) * b.mult
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1
      return 0
    })
  }, [filteredData, sortField, sortOrder])

  // Pagination
  const totalPages = Math.ceil(sortedData.length / itemsPerPage)
  const paginatedData = sortedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const toggleSelectAll = () => {
    if (selectedItems.length === paginatedData.length) {
      setSelectedItems([])
    } else {
      setSelectedItems(paginatedData.map(item => ({ batchNo: item.batchNo, doNumber: item.doNumber || "" })))
    }
  }

  const toggleSelect = (batchNo: string, doNumber: string) => {
    setSelectedItems(prev => {
      const exists = prev.find(i => i.batchNo === batchNo && i.doNumber === doNumber)
      if (exists) {
        return prev.filter(i => !(i.batchNo === batchNo && i.doNumber === doNumber))
      } else {
        return [...prev, { batchNo, doNumber }]
      }
    })
  }

  const handleDelete = async (batchNo: string, doNumber: string) => {
    if (!doNumber) {
      alert(pick("Cannot delete carry forward stock directly.", "Tidak boleh memadam stok bawa hadapan secara terus."))
      return
    }
    if (!confirm(pick(`Are you sure you want to delete Batch ${batchNo}? This may cause negative stock balances if already used.`, `Adakah anda pasti mahu memadam Kelompok ${batchNo}? Ini mungkin menyebabkan baki stok negatif jika sudah digunakan.`))) {
      return
    }
    setIsDeletingId(batchNo)
    const res = await deleteTransferInItem(batchNo, doNumber)
    if (!res.success) alert(pick("Failed to delete: ", "Gagal memadam: ") + res.error)
    else setSelectedItems(prev => prev.filter(i => !(i.batchNo === batchNo && i.doNumber === doNumber)))
    setIsDeletingId(null)
  }

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return
    const invalid = selectedItems.find(i => !i.doNumber)
    if (invalid) {
      alert(pick("Cannot bulk delete carry forward stock.", "Tidak boleh memadam stok bawa hadapan secara pukal."))
      return
    }
    if (!confirm(pick(`Are you sure you want to delete ${selectedItems.length} items?`, `Adakah anda pasti mahu memadam ${selectedItems.length} item?`))) {
      return
    }
    setIsBulkDeleting(true)
    const res = await bulkDeleteTransferInItems(selectedItems)
    if (!res.success) alert(pick("Failed to bulk delete: ", "Gagal memadam secara pukal: ") + res.error)
    else setSelectedItems([])
    setIsBulkDeleting(false)
  }

  const handleSort = (field: keyof StockItem) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
    setCurrentPage(1)
  }

  const handleExport = () => {
    const exportData = sortedData.map(item => ({
      Category: item.category,
      "Batch Number": item.batchNo,
      "Balance (Bags/Box)": Number(item.bags.toFixed(3)),
      Multiplier: item.mult,
      "Total PCS": Math.round(item.bags * item.mult),
      "DO Number": item.doNumber || "-"
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Production Stock")
    XLSX.writeFile(wb, `Production_Stock_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 sm:p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50/50">
        <div className="relative w-full sm:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-amber-500 focus:border-amber-500 font-medium"
            placeholder={pick("Search SKU or Batch...", "Cari SKU atau Kelompok...")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
          />
        </div>

        <button
          onClick={handleExport}
          className="flex items-center justify-center px-4 py-2 border border-transparent text-sm font-black uppercase tracking-wider rounded-lg shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
        >
          <Download className="w-4 h-4 mr-2" />
          {pick("Export to Excel", "Eksport ke Excel")}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {hasAdminAccess && (
                <th scope="col" className="w-12 px-6 py-4 text-left">
                  <button onClick={toggleSelectAll} className="text-gray-400 hover:text-emerald-600 focus:outline-none">
                    {selectedItems.length === paginatedData.length && paginatedData.length > 0 ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>
                </th>
              )}
              <th 
                scope="col" 
                className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort("category")}
              >
                <div className="flex items-center">
                  {pick("SKU / Category", "SKU / Kategori")}
                  <ArrowUpDown className="ml-1 w-3 h-3" />
                </div>
              </th>
              <th 
                scope="col" 
                className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort("batchNo")}
              >
                <div className="flex items-center">
                  {pick("Batch Number", "Nombor Kelompok")}
                  <ArrowUpDown className="ml-1 w-3 h-3" />
                </div>
              </th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                {pick("DO Number", "Nombor DO")}
              </th>
              <th 
                scope="col" 
                className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort("bags")}
              >
                <div className="flex items-center justify-end">
                  {pick("Total PCS (Balance)", "Jumlah Unit (Baki)")}
                  <ArrowUpDown className="ml-1 w-3 h-3" />
                </div>
              </th>
              {hasAdminAccess && (
                <th scope="col" className="px-6 py-4 text-right text-xs font-black text-gray-500 uppercase tracking-wider">
                  {pick("Actions", "Tindakan")}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={hasAdminAccess ? 6 : 4} className="px-6 py-12 text-center text-gray-500">
                  <PackageOpen className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                  <p className="text-base font-medium">{pick("No active stock found", "Tiada stok aktif ditemui")}</p>
                  <p className="text-sm mt-1">{pick("All batches are fully used or nothing matches your search.", "Semua kelompok telah habis digunakan atau tiada yang sepadan dengan carian anda.")}</p>
                </td>
              </tr>
            ) : (
              paginatedData.map((item, idx) => {
                const isSelected = selectedItems.find(i => i.batchNo === item.batchNo && i.doNumber === item.doNumber)
                const isDeleting = isDeletingId === item.batchNo || (isBulkDeleting && !!isSelected)

                return (
                  <tr key={`${item.batchNo}-${item.category}-${idx}`} className={`transition-colors ${isDeleting ? 'opacity-50' : 'hover:bg-amber-50/50'} ${isSelected ? 'bg-emerald-50/50' : ''}`}>
                    {hasAdminAccess && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        {item.doNumber ? (
                          <button onClick={() => toggleSelect(item.batchNo, item.doNumber!)} className="text-gray-400 hover:text-emerald-600 focus:outline-none">
                            {isSelected ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <Square className="w-5 h-5" />
                            )}
                          </button>
                        ) : null}
                      </td>
                    )}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-800">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      {item.batchNo}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-500">
                      {item.doNumber ? (
                        <span className="text-indigo-600">{item.doNumber}</span>
                      ) : (
                        <span className="text-gray-400">{pick("Carry Forward", "Bawa Hadapan")}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                      <div className="font-black text-emerald-600 text-base">
                        {Math.round(item.bags * item.mult).toLocaleString()}
                      </div>
                      <div className="text-xs font-medium text-gray-500">
                        {Number(item.bags.toFixed(3))} {item.mult > 1000 ? pick("bags", "beg") : pick("box", "kotak")} × {item.mult}
                      </div>
                    </td>
                    {hasAdminAccess && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {item.doNumber && item.transferInId ? (
                          <div className="flex justify-end space-x-2">
                            <Link href={`/forms/production/transfer-in/${item.transferInId}/edit`} className="text-amber-600 hover:text-amber-900 font-black flex items-center bg-amber-50 px-2 py-1.5 rounded hover:bg-amber-100 transition-colors">
                              <Pencil className="w-3.5 h-3.5 mr-1" /> {pick("Edit", "Sunting")}
                            </Link>
                            <button 
                              onClick={() => handleDelete(item.batchNo, item.doNumber!)}
                              disabled={isDeleting || isBulkDeleting}
                              className="text-red-600 hover:text-red-900 font-black flex items-center bg-red-50 px-2 py-1.5 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                            >
                              {isDeleting ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1" />} {pick("Delete", "Padam")}
                            </button>
                          </div>
                        ) : null}
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
          {hasAdminAccess && selectedItems.length > 0 && (
            <tfoot className="bg-red-50 border-t-2 border-red-200">
              <tr>
                <td colSpan={6} className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-red-800">
                      {selectedItems.length} {pick("item(s) selected", "item dipilih")}
                    </span>
                    <button
                      onClick={handleBulkDelete}
                      disabled={isBulkDeleting}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg font-black uppercase tracking-wider text-sm hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50 flex items-center"
                    >
                      {isBulkDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                      {pick("Delete Selected", "Padam Dipilih")}
                    </button>
                  </div>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700 font-medium">
                {pick("Showing", "Memaparkan")} <span className="font-bold">{(currentPage - 1) * itemsPerPage + 1}</span> {pick("to", "hingga")} <span className="font-bold">{Math.min(currentPage * itemsPerPage, sortedData.length)}</span> {pick("of", "daripada")} <span className="font-bold">{sortedData.length}</span> {pick("results", "keputusan")}
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pick("Previous", "Sebelumnya")}
                </button>
                <div className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-black text-gray-700">
                  {currentPage} / {totalPages}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pick("Next", "Seterusnya")}
                </button>
              </nav>
            </div>
          </div>
          <div className="flex items-center justify-between w-full sm:hidden">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              {pick("Previous", "Sebelumnya")}
            </button>
            <span className="text-sm font-medium text-gray-700">{pick("Page", "Halaman")} {currentPage} {pick("of", "daripada")} {totalPages}</span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              {pick("Next", "Seterusnya")}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
