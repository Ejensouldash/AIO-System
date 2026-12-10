"use client"

import { useState, useEffect, useRef } from "react"
import { LogOut, User, PanelLeftClose, PanelLeftOpen, Bell, Truck, ArrowRight, ExternalLink } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { useI18n } from "@/components/i18n/I18nProvider"
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher"
import { getIntlLocale } from "@/lib/i18n/config"

export type IncomingSalesOrderSummary = {
  id: string
  internalSoNo: string
  customerName: string
  poNumber: string | null
  totalCartons: number
  submittedAt: string
}

export function Topbar({ 
  user, 
  onMenuClick,
  isCollapsed,
  onToggleCollapse,
  initialIncomingOrders = []
}: { 
  user: any, 
  onMenuClick?: () => void,
  isCollapsed?: boolean,
  onToggleCollapse?: () => void,
  initialIncomingOrders?: IncomingSalesOrderSummary[]
}) {
  const pathname = usePathname()
  const { t, locale } = useI18n()
  const [orders, setOrders] = useState<IncomingSalesOrderSummary[]>(initialIncomingOrders)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const isWarehouseStaff =
    user?.role === "SUPERADMIN" ||
    (Array.isArray(user?.modules) && user.modules.includes("WAREHOUSE"))

  // Fetch immediately on mount (non-blocking) + keep fresh via background polling
  useEffect(() => {
    if (!isWarehouseStaff) return

    let active = true
    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/warehouse/notifications")
        if (res.ok && active) {
          const data = await res.json()
          if (Array.isArray(data.incomingSalesOrders)) {
            setOrders(data.incomingSalesOrders)
          }
        }
      } catch {
        // Ignore network polling glitches silently
      }
    }

    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30_000)
    const handleFocus = () => fetchNotifications()
    window.addEventListener("focus", handleFocus)

    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [isWarehouseStaff])

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick)
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick)
    }
  }, [isDropdownOpen])

  let title = t("nav.controlTowerDashboard")
  if (pathname.includes("/forms/warehouse/trace")) title = t("nav.doTraceability")
  else if (pathname.includes("/forms/warehouse/gatepass/security")) title = t("nav.securityGateScanner")
  else if (pathname.includes("/forms/warehouse/gatepass")) title = t("nav.gatepassPlanning")
  else if (pathname.includes("/forms/warehouse/distribution")) title = t("nav.distributionOrders")
  else if (pathname.includes("/forms/warehouse/quarantine")) title = t("nav.quarantineReturns")
  else if (pathname.includes("/forms/warehouse/reports/raw-material")) title = t("nav.rawMaterialWithdrawal")
  else if (pathname.includes("/forms/warehouse/overview")) title = t("nav.warehouseOverview")
  else if (pathname.includes("/forms/warehouse/dashboard")) title = t("nav.liveInventoryTransfers")
  else if (pathname.includes("/forms/warehouse")) title = t("nav.warehouseManagement")
  else if (pathname.includes("/forms/production/daily-report")) title = t("nav.dailyKarShiftLogs")
  else if (pathname.includes("/forms/production/handover")) title = t("nav.productionHandover")
  else if (pathname.includes("/forms/production/stock")) title = t("nav.productionStock")
  else if (pathname.includes("/forms/production/hold-items")) title = t("nav.productionQuarantine")
  else if (pathname.includes("/forms/production/transfer-in")) title = t("nav.rawMaterialTransferIn")
  else if (pathname.includes("/forms/dashboard")) title = t("nav.productionDashboard")
  else if (pathname.includes("/forms/production")) title = t("nav.productionOperations")
  else if (pathname.includes("/forms/sales-ordering/customers")) title = t("nav.customerMasterDirectory")
  else if (pathname.includes("/forms/sales-ordering/credit-check")) title = t("nav.poSoaCreditEval")
  else if (pathname.includes("/forms/sales-ordering/intake")) title = t("nav.poUploadIntakeQueue")
  else if (pathname.includes("/forms/sales-ordering/orders")) title = t("nav.salesOrders")
  else if (pathname.includes("/forms/sales-ordering/documents")) title = t("nav.documentControl")
  else if (pathname.includes("/forms/sales-ordering")) title = t("nav.salesOrderingDept")
  else if (pathname.includes("/forms/maintenance/tickets/service-requests")) title = t("nav.serviceRequests")
  else if (pathname.includes("/forms/maintenance/tickets/notifications")) title = t("nav.fmsEmailAlertsOutbox")
  else if (pathname.includes("/forms/maintenance/tickets/qr")) title = t("nav.fmsQrPoster")
  else if (pathname.includes("/forms/maintenance/tickets/new")) title = t("nav.newFmsWorkRequest")
  else if (pathname.includes("/forms/maintenance/tickets")) title = t("nav.fmsWorkRequests")
  else if (pathname.includes("/forms/maintenance/dashboard")) title = t("nav.fmsInventoryDashboard")
  else if (pathname.includes("/forms/maintenance/assets")) title = t("nav.fmsAssetLedger")
  else if (pathname.includes("/forms/maintenance")) title = t("nav.facilitiesMaintenanceFms")
  else if (pathname.includes("/dashboard/assets/list")) title = t("nav.masterAssetList")
  else if (pathname.includes("/dashboard/assets/new")) title = t("nav.registerNewAsset")
  else if (pathname.includes("/dashboard/assets/audit")) title = t("nav.assetAuditQrScanner")
  else if (pathname.includes("/dashboard/assets/qr") || pathname.includes("/dashboard/assets/print-qr")) title = t("nav.assetQrPrinting")
  else if (pathname.includes("/dashboard/assets/report")) title = t("nav.assetRegistryReport")
  else if (pathname.includes("/dashboard/assets/")) title = t("nav.assetDetails")
  else if (pathname.includes("/dashboard/assets")) title = t("nav.enterpriseAssets")
  else if (pathname.includes("/users")) title = t("nav.userAdministration")
  else if (pathname.includes("/settings")) title = t("nav.accountProfileSettings")

  return (
    <header className="bg-white/95 backdrop-blur-md md:bg-white border-b border-gray-200 h-14 md:h-16 flex items-center justify-between px-3 md:px-6 shadow-sm sticky top-0 z-30 transition-colors">
      <div className="flex items-center min-w-0 gap-2 md:gap-0">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="md:hidden w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-sm shadow-sm shrink-0"
            aria-label={t("nav.openMobileMenu")}
            title={t("nav.openAppsMenu")}
          >
            A
          </button>
        )}
        {onToggleCollapse && (
          <button 
            onClick={onToggleCollapse}
            title={isCollapsed ? t("nav.expandSidebar") : t("nav.minimizeSidebar")}
            className="hidden md:flex mr-3 p-2 -ml-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800 rounded-lg transition-colors items-center justify-center"
            aria-label={t("nav.toggleSidebar")}
          >
            {isCollapsed ? <PanelLeftOpen className="h-5 w-5 text-cyan-600" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        )}
        <div className="min-w-0">
          <p className="md:hidden text-[9px] font-extrabold uppercase tracking-widest text-cyan-600 leading-none mb-0.5">
            {t("common.brandFull")}
          </p>
          <h2
            key={title}
            className="text-sm sm:text-base md:text-xl font-black text-slate-800 tracking-tight truncate animate-title-slide leading-tight"
          >
            {title}
          </h2>
        </div>
      </div>
      
      <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4 shrink-0">
        {/* Global Bilingual EN / BM Switcher */}
        <LanguageSwitcher variant="topbar" />

        {/* Warehouse Incoming Sales Order Notification Bell */}
        {isWarehouseStaff && (
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title={t("nav.warehouseNotifTitle")}
              aria-label={t("nav.incomingSalesOrders")}
            >
              <Bell className="h-5 w-5" />
              {orders.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow-sm animate-pulse">
                  {orders.length > 99 ? "99+" : orders.length}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-amber-400" />
                    <span className="text-sm font-black tracking-tight">{t("nav.incomingSalesOrders")}</span>
                  </div>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-black text-amber-300">
                    {t("nav.awaitingDoCount", { count: orders.length })}
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {orders.length === 0 ? (
                    <div className="p-6 text-center text-xs font-semibold text-slate-500">
                      {t("nav.noPendingSalesOrders")}
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div key={order.id} className="p-3.5 hover:bg-slate-50 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-slate-900 truncate">
                              {order.internalSoNo}
                            </p>
                            <p className="text-xs font-bold text-slate-700 truncate">
                              {order.customerName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {order.poNumber ? `PO: ${order.poNumber}` : t("nav.directSalesOrder")}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-amber-50 px-2 py-1 text-xs font-black text-amber-700 border border-amber-200">
                            {order.totalCartons.toLocaleString()} CTN
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between pt-1 text-[11px]">
                          <span className="text-slate-400">
                            {new Date(order.submittedAt).toLocaleTimeString(getIntlLocale(locale), {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <Link
                            href={`/forms/warehouse/distribution/new?soId=${order.id}`}
                            onClick={() => setIsDropdownOpen(false)}
                            className="inline-flex items-center gap-1 font-black text-cyan-600 hover:text-cyan-700"
                          >
                            {t("nav.createDo")} <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-slate-100 bg-slate-50 p-2.5 text-center">
                  <Link
                    href="/forms/warehouse/overview"
                    onClick={() => setIsDropdownOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-black text-slate-700 hover:text-slate-950"
                  >
                    {t("nav.openWarehouseOverview")} <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <Link 
          href="/settings"
          className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors group cursor-pointer"
          title={t("nav.profileSettings")}
        >
          <div className="bg-cyan-100 p-1.5 rounded-full group-hover:bg-cyan-200 transition-colors">
            <User className="h-4 w-4 text-cyan-700" />
          </div>
          <span className="text-sm font-semibold text-gray-700 group-hover:text-gray-900 hidden sm:block">{user.name}</span>
        </Link>
        
        <div className="hidden md:block h-6 w-px bg-gray-300 mx-1"></div>
        
        <button 
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="hidden md:flex items-center text-sm font-bold text-red-600 hover:text-red-700 transition-colors cursor-pointer"
          title={t("nav.signOutTitle")}
        >
          <LogOut className="h-4 w-4 mr-1.5" />
          <span>{t("nav.signOut")}</span>
        </button>
      </div>
    </header>
  )
}
