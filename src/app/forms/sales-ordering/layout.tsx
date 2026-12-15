import { redirect } from "next/navigation"
import { canAccessSalesOrderingTab, canViewSalesOrders, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { SalesOrderingTabs } from "@/components/sales-ordering/SalesOrderingTabs"
import { getServerI18n } from "@/lib/i18n/server"

export default async function SalesOrderingLayout({ children }: { children: React.ReactNode }) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  const { pick } = await getServerI18n()

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-3">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-700">{pick("Sales Ordering Department", "Jabatan Pesanan Jualan")}</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950">{pick("Order Intake & Fulfilment", "Kemasukan & Pemenuhan Pesanan")}</h1>
      </header>
      <SalesOrderingTabs permissions={{
        dashboard: canAccessSalesOrderingTab(access, "dashboard"),
        customers: canAccessSalesOrderingTab(access, "customers"),
        documents: canAccessSalesOrderingTab(access, "documents"),
        intake: canAccessSalesOrderingTab(access, "intake"),
        creditCheck: canAccessSalesOrderingTab(access, "creditCheck"),
        orders: canViewSalesOrders(access),
        isSuperAdmin: access.isSuperAdmin,
      }} />
      {children}
    </main>
  )
}
