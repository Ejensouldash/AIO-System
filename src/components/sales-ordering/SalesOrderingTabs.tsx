"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { FileCheck, FileSearch, LayoutDashboard, ShieldCheck, ShoppingCart, Users } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

type TabPermissions = {
  dashboard: boolean
  customers: boolean
  documents: boolean
  intake: boolean
  creditCheck: boolean
  orders: boolean
  isSuperAdmin?: boolean
}

export function SalesOrderingTabs({ permissions }: { permissions: TabPermissions }) {
  const pathname = usePathname()
  const { pick } = useI18n()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  const currentPath = pendingHref || pathname

  const visibleTabs = [
    ...(permissions.dashboard ? [{ label: pick("Dashboard", "Papan Pemuka"), href: "/forms/sales-ordering", icon: LayoutDashboard }] : []),
    ...(permissions.customers ? [{ label: pick("Customers", "Pelanggan"), href: "/forms/sales-ordering/customers", icon: Users }] : []),
    ...(permissions.documents ? [{ label: pick("Documents", "Dokumen"), href: "/forms/sales-ordering/documents", icon: FileCheck }] : []),
    ...(permissions.intake ? [{ label: pick("PO Upload", "Muat Naik PO"), href: "/forms/sales-ordering/intake", icon: FileSearch }] : []),
    ...(permissions.creditCheck ? [{ label: pick("PO-SOA Check", "Semakan PO-SOA"), href: "/forms/sales-ordering/credit-check", icon: ShieldCheck }] : []),
    ...(permissions.orders ? [{ label: pick("Sales Orders", "Pesanan Jualan (SO)"), href: "/forms/sales-ordering/orders", icon: ShoppingCart }] : []),
  ]
  return (
    <nav className="mb-7 flex gap-2 overflow-x-auto border-b border-slate-200" aria-label={pick("Sales Ordering navigation", "Navigasi Pesanan Jualan")}>
      {visibleTabs.map(tab => {
        const active = tab.href === "/forms/sales-ordering"
          ? currentPath === tab.href
          : tab.href === "/forms/sales-ordering/documents"
            ? currentPath.startsWith("/forms/sales-ordering/documents") || currentPath.startsWith("/forms/sales-ordering/po-customer")
            : currentPath.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            onClick={() => setPendingHref(tab.href)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-black transition ${active ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            <tab.icon className="h-4 w-4" /> {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
