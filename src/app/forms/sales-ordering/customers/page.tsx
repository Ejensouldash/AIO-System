export const dynamic = "force-dynamic"

import { prisma } from "@/lib/prisma"
import { CustomerMasterImport } from "@/components/sales-ordering/CustomerMasterImport"
import { SalesOrderingPagination } from "@/components/sales-ordering/Pagination"
import { CustomerPageTabs } from "@/components/sales-ordering/CustomerPageTabs"
import { CustomerPricingButton } from "@/components/sales-ordering/CustomerPricingButton"
import { getMasterPricesAction } from "@/app/actions/pricing"
import { canAccessSalesOrderingTab, canManageSalesOrderingCustomers, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"
import { redirect } from "next/navigation"

const PAGE_SIZE = 10

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; tab?: string }>
}) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessSalesOrderingTab(access, "customers")) redirect(firstSalesOrderingPath(access))
  const { pick, tStatus } = await getServerI18n()
  
  const { q = "", page: rawPage, tab = "CUSTOMERS" } = (await searchParams) || {}
  const parsedPage = Number(rawPage)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1
  const where = q ? { OR: [{ customerCode: { contains: q, mode: "insensitive" as const } }, { legalName: { contains: q, mode: "insensitive" as const } }, { sageCustomerId: { contains: q, mode: "insensitive" as const } }] } : undefined
  const isPricingTab = tab === "PRICING"

  // Optimization: Do NOT eagerly query 500 customers + all skuPrices on initial render unless user requested tab=PRICING
  const [total, customers, rawRegistrations, masterPrices, allCustomersForPricing] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      include: {
        addresses: { take: 1, orderBy: { isDefaultBilling: "desc" } },
        skuPrices: true,
      },
      orderBy: { legalName: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE
    }),
    prisma.customerRegistration.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        createdCustomer: {
          select: { id: true, customerCode: true, legalName: true }
        }
      }
    }),
    getMasterPricesAction(),
    isPricingTab
      ? prisma.customer.findMany({
          select: {
            id: true,
            customerCode: true,
            legalName: true,
            tradingName: true,
            skuPrices: true,
          },
          orderBy: { legalName: "asc" },
          take: 500,
        })
      : Promise.resolve([]),
  ])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const activePage = Math.min(page, totalPages)
  const hrefForPage = (nextPage: number) => `/forms/sales-ordering/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(nextPage) })}`

  const registrations = rawRegistrations.map(r => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
  }))

  const pricingCustomers = allCustomersForPricing.map(c => {
    const customPrices: Record<string, number> = {}
    for (const sp of c.skuPrices) {
      customPrices[sp.sku] = Number(sp.unitPrice)
    }
    return {
      id: c.id,
      customerCode: c.customerCode,
      legalName: c.legalName,
      tradingName: c.tradingName,
      customPrices,
    }
  })

  const customersContent = (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-950">{pick("Customer Master", "Induk Pelanggan")}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {pick(
            `${total.toLocaleString()} customer records found. Search and import are separate from transaction history.`,
            `${total.toLocaleString()} rekod pelanggan ditemui. Carian dan import diasingkan daripada sejarah transaksi.`
          )}
        </p>
      </div>

      {canManageSalesOrderingCustomers(access) && <CustomerMasterImport />}

      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder={pick("Search Customer ID, Sage ID or name...", "Cari ID Pelanggan, ID Sage atau nama...")} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold outline-none focus:border-cyan-500" />
        <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-black text-white">{pick("Search", "Cari")}</button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">{pick("Customer", "Pelanggan")}</th>
                <th className="px-5 py-3">{pick("Classification", "Klasifikasi")}</th>
                <th className="px-5 py-3">{pick("Terms", "Terma")}</th>
                <th className="px-5 py-3">{pick("Address", "Alamat")}</th>
                <th className="px-5 py-3 text-center">{pick("SKU Pricing", "Harga SKU")}</th>
                <th className="px-5 py-3">{pick("Status", "Status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map(customer => (
                <tr key={customer.id} className="align-top hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-black text-slate-900">{customer.legalName}</p>
                    <p className="mt-1 text-xs text-slate-500">{customer.customerCode}{customer.sageCustomerId ? ` · ${customer.sageCustomerId}` : ""}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {customer.customerType || "-"}
                    <br />
                    <span className="text-xs text-slate-400">{customer.customerSubtype || ""} {customer.zone ? `· ${customer.zone}` : ""}</span>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-700">{customer.creditTermsRaw || "-"}</td>
                  <td className="max-w-sm px-5 py-4 text-xs leading-5 text-slate-500">{customer.addresses[0]?.fullAddress || pick("No address", "Tiada alamat")}</td>
                  <td className="px-5 py-4 text-center">
                    <CustomerPricingButton
                      customerId={customer.id}
                      customerName={customer.legalName}
                      customCount={customer.skuPrices.length}
                    />
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${customer.importStatus === "READY" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {customer.importStatus === "READY" ? pick("READY", "SEDIA") : tStatus(customer.importStatus)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!customers.length && <p className="p-10 text-center text-sm text-slate-500">{pick("No customers found.", "Tiada pelanggan ditemui.")}</p>}
        <SalesOrderingPagination page={activePage} totalPages={totalPages} hrefForPage={hrefForPage} />
      </div>
    </div>
  )

  return (
    <CustomerPageTabs
      customersContent={customersContent}
      registrations={registrations}
      masterPrices={masterPrices}
      initialPricingCustomers={pricingCustomers}
      initialTab={isPricingTab ? "PRICING" : "CUSTOMERS"}
    />
  )
}
