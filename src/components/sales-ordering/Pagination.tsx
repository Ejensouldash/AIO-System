import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { getServerI18n } from "@/lib/i18n/server"

export async function SalesOrderingPagination({ page, totalPages, hrefForPage }: { page: number; totalPages: number; hrefForPage: (page: number) => string }) {
  if (totalPages <= 1) return null
  const { pick } = await getServerI18n()
  return (
    <nav className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3" aria-label={pick("Pagination", "Penomboran Halaman")}>
      <p className="text-xs font-bold text-slate-500">{pick(`Page ${page} of ${totalPages}`, `Halaman ${page} daripada ${totalPages}`)}</p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={hrefForPage(page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:border-cyan-400">
            <ChevronLeft className="h-4 w-4" /> {pick("Previous", "Sebelumnya")}
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-300">
            <ChevronLeft className="h-4 w-4" /> {pick("Previous", "Sebelumnya")}
          </span>
        )}
        {page < totalPages ? (
          <Link href={hrefForPage(page + 1)} className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-black text-white hover:bg-cyan-700">
            {pick("Next", "Seterusnya")} <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg bg-slate-200 px-3 py-2 text-xs font-black text-slate-400">
            {pick("Next", "Seterusnya")} <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </nav>
  )
}
