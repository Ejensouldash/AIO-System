export const dynamic = "force-dynamic"

import Link from "next/link"
import { redirect } from "next/navigation"
import { FolderOpen, Search } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import { canAccessBdCustomers, firstBdPath, getBdAccess } from "@/lib/business-development/access"

export default async function BdCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessBdCustomers(access)) redirect(firstBdPath(access))

  const { pick, formatDate } = await getServerI18n()
  const q = (await searchParams).q?.trim() || ""
  const where: Prisma.CustomerWhereInput = q
    ? {
        OR: [
          { legalName: { contains: q, mode: "insensitive" } },
          { tradingName: { contains: q, mode: "insensitive" } },
          { customerCode: { contains: q, mode: "insensitive" } },
        ],
      }
    : {}

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { legalName: "asc" },
    take: 100,
    select: {
      id: true,
      customerCode: true,
      legalName: true,
      tradingName: true,
      creditTermsRaw: true,
      _count: { select: { bdDocuments: true, salesOrders: true } },
      bdDocuments: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  })

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{pick("Customer Filing", "Fail Pelanggan")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            "One folder per customer for registration forms, SSM, bank header, payment terms, quotations and agreements.",
            "Satu folder bagi setiap pelanggan untuk borang pendaftaran, SSM, pengepala bank, terma bayaran, sebut harga dan perjanjian.",
          )}
        </p>
      </div>

      <form className="relative max-w-xl" action="/business-development/customers">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          name="q"
          defaultValue={q}
          placeholder={pick("Search customer name or code…", "Cari nama atau kod pelanggan…")}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
        />
      </form>

      {customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {pick("No customers found.", "Tiada pelanggan ditemui.")}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {customers.map(c => (
            <Link key={c.id} href={`/business-development/customers/${c.id}`} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md">
              <div className="flex items-start gap-3">
                <FolderOpen className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 group-hover:text-teal-700">{c.legalName}</p>
                  <p className="text-xs text-slate-500">
                    {c.customerCode}
                    {c.tradingName ? ` · ${c.tradingName}` : ""}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {pick(`${c._count.bdDocuments} files · ${c._count.salesOrders} SO`, `${c._count.bdDocuments} fail · ${c._count.salesOrders} SO`)}
                    {c.creditTermsRaw ? ` · ${c.creditTermsRaw}` : ""}
                  </p>
                  {c.bdDocuments[0] && (
                    <p className="text-[11px] text-slate-400">{pick("Last upload", "Muat naik terakhir")} {formatDate(c.bdDocuments[0].createdAt)}</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
