export const dynamic = "force-dynamic"

import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import { canAccessBdCustomers, canSeeAllBdOrders, firstBdPath, getBdAccess } from "@/lib/business-development/access"
import { CustomerFolderClient } from "./CustomerFolderClient"

export default async function BdCustomerFolderPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessBdCustomers(access)) redirect(firstBdPath(access))

  const { pick, formatDate, tStatus } = await getServerI18n()
  const { id } = await params
  const customer = await prisma.customer.findUnique({
    where: { id },
    select: {
      id: true,
      customerCode: true,
      legalName: true,
      tradingName: true,
      creditTermsRaw: true,
      pic: true,
      phonePrimary: true,
      email: true,
      addresses: { select: { fullAddress: true }, take: 1 },
      bdDocuments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          category: true,
          title: true,
          documentNumber: true,
          documentDate: true,
          fileName: true,
          fileSize: true,
          remarks: true,
          uploadedById: true,
          createdAt: true,
          uploadedBy: { select: { name: true } },
        },
      },
      salesOrders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, internalSoNo: true, poNumber: true, status: true, grandTotal: true, invoiceNo: true, createdAt: true },
      },
    },
  })
  if (!customer) notFound()

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Link href="/business-development/customers" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> {pick("All customers", "Semua pelanggan")}
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="font-mono text-xs font-bold text-slate-500">{customer.customerCode}</p>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{customer.legalName}</h1>
        {customer.tradingName && <p className="text-sm text-slate-500">{customer.tradingName}</p>}
        <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
          <p><span className="text-xs font-bold uppercase text-slate-400">{pick("Credit terms", "Terma kredit")}</span><br />{customer.creditTermsRaw || "—"}</p>
          <p><span className="text-xs font-bold uppercase text-slate-400">PIC</span><br />{[customer.pic, customer.phonePrimary, customer.email].filter(Boolean).join(" · ") || "—"}</p>
          <p><span className="text-xs font-bold uppercase text-slate-400">{pick("Address", "Alamat")}</span><br />{customer.addresses[0]?.fullAddress || "—"}</p>
        </div>
      </div>

      <CustomerFolderClient
        customerId={customer.id}
        canDeleteAll={canSeeAllBdOrders(access)}
        currentUserId={access.userId}
        documents={customer.bdDocuments.map(d => ({
          id: d.id,
          category: d.category,
          title: d.title,
          documentNumber: d.documentNumber,
          documentDate: d.documentDate ? d.documentDate.toISOString().slice(0, 10) : null,
          fileName: d.fileName,
          fileSize: d.fileSize,
          remarks: d.remarks,
          uploadedById: d.uploadedById,
          uploadedBy: d.uploadedBy.name,
          createdAt: d.createdAt.toISOString(),
        }))}
      />

      <div>
        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-slate-700">{pick("Recent Sales Orders", "Pesanan Jualan Terkini")}</h2>
        {customer.salesOrders.length === 0 ? (
          <p className="text-sm text-slate-500">{pick("No Sales Orders yet.", "Belum ada Pesanan Jualan.")}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-slate-100">
                {customer.salesOrders.map(so => (
                  <tr key={so.id}>
                    <td className="px-4 py-2.5">
                      <a href={`/api/sales-ordering/pdf/so/${so.id}`} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold text-cyan-700 hover:underline">{so.internalSoNo}</a>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{so.poNumber ? `PO ${so.poNumber}` : "—"}</td>
                    <td className="px-4 py-2.5 text-slate-600">{so.invoiceNo || "—"}</td>
                    <td className="px-4 py-2.5 text-slate-600">{tStatus(so.status)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">RM {Number(so.grandTotal).toLocaleString("en-MY", { minimumFractionDigits: 2 })}</td>
                    <td className="px-4 py-2.5 text-right text-xs text-slate-400">{formatDate(so.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
