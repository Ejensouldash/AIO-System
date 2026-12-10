"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { LayoutDashboard, Package, Truck, AlertOctagon, ClipboardCheck, ShieldCheck, FileBarChart } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

/**
 * `fullWarehouse` is false for production staff holding only RAW_MATERIAL_WITHDRAWAL. They get the
 * Reports tab alone, since that is where the Daily Raw Material screens live; showing tabs that
 * redirect straight back out would just look broken.
 */
export function WarehouseTabs({
  fullWarehouse = true,
  gatePass = false,
  security = false,
  reports = true,
}: {
  fullWarehouse?: boolean
  gatePass?: boolean
  security?: boolean
  reports?: boolean
}) {
  const pathname = usePathname()
  const { pick } = useI18n()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  const currentPath = pendingHref || pathname

  return (
    <div className="mb-8 border-b border-gray-200 overflow-x-auto">
      <div className="flex space-x-8 min-w-max px-2">
        {fullWarehouse && (
          <>
            <Link
              href={"/forms/warehouse/overview" as any}
              onClick={() => setPendingHref("/forms/warehouse/overview")}
              className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
                currentPath === "/forms/warehouse/overview"
                  ? "border-emerald-500 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <LayoutDashboard className="w-5 h-5 mr-2" />
              {pick("Dashboard", "Ringkasan")}
            </Link>

            <Link
              href="/forms/warehouse/dashboard"
              onClick={() => setPendingHref("/forms/warehouse/dashboard")}
              className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
                currentPath === "/forms/warehouse/dashboard"
                  ? "border-emerald-500 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <Package className="w-5 h-5 mr-2" />
              {pick("Inventory & Transfers", "Inventori & Pindahan")}
            </Link>

            <Link
              href="/forms/warehouse/distribution"
              onClick={() => setPendingHref("/forms/warehouse/distribution")}
              className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
                currentPath.startsWith("/forms/warehouse/distribution")
                  ? "border-blue-500 text-blue-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <Truck className="w-5 h-5 mr-2" />
              {pick("Distribution (DO)", "Pengedaran (DO)")}
            </Link>

            <Link
              href="/forms/warehouse/quarantine"
              onClick={() => setPendingHref("/forms/warehouse/quarantine")}
              className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
                currentPath.startsWith("/forms/warehouse/quarantine")
                  ? "border-red-500 text-red-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <AlertOctagon className="w-5 h-5 mr-2" />
              {pick("Quarantine / Returns", "Kuarantin & Pulangan")}
            </Link>
          </>
        )}

        {gatePass && (
          <Link
            href="/forms/warehouse/gatepass"
            onClick={() => setPendingHref("/forms/warehouse/gatepass")}
            className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
              currentPath.startsWith("/forms/warehouse/gatepass") && !currentPath.startsWith("/forms/warehouse/gatepass/security")
                ? "border-cyan-500 text-cyan-700"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <ClipboardCheck className="w-5 h-5 mr-2" />
            {pick("Gatepass Planning", "Perancangan Gatepass")}
          </Link>
        )}

        {security && (
          <Link
            href="/forms/warehouse/gatepass/security"
            onClick={() => setPendingHref("/forms/warehouse/gatepass/security")}
            className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
              currentPath.startsWith("/forms/warehouse/gatepass/security")
                ? "border-amber-500 text-amber-700"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <ShieldCheck className="w-5 h-5 mr-2" />
            {pick("Security Gate", "Pintu Keselamatan")}
          </Link>
        )}

        {reports && (
          <Link
            href="/forms/warehouse/reports"
            onClick={() => setPendingHref("/forms/warehouse/reports")}
            className={`flex items-center pb-4 text-sm font-black uppercase tracking-wider border-b-4 transition-colors ${
              currentPath.startsWith("/forms/warehouse/reports")
                ? "border-purple-500 text-purple-700" 
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <FileBarChart className="w-5 h-5 mr-2" />
            {fullWarehouse ? pick("Reports", "Laporan") : pick("Daily Raw Material", "Bahan Mentah Harian")}
          </Link>
        )}
      </div>
    </div>
  )
}
