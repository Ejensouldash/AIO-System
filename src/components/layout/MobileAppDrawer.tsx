"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { signOut } from "next-auth/react"
import { useI18n } from "@/components/i18n/I18nProvider"
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher"
import {
  X,
  LogOut,
  Settings,
  Users,
  ShoppingCart,
  Factory,
  Warehouse,
  Wrench,
  Package,
  QrCode,
  PlusCircle,
  ShieldCheck,
  ChevronDown,
  Loader2,
  LayoutDashboard,
  Network,
  ClipboardCheck,
  Briefcase,
  type LucideIcon,
} from "lucide-react"

type DrawerLink = {
  label: string
  href: string
}

type DrawerGroup = {
  key: string
  title: string
  icon: LucideIcon
  badgeClass: string
  links: DrawerLink[]
}

export function MobileAppDrawer({
  isOpen,
  onClose,
  role,
  user,
}: {
  isOpen: boolean
  onClose: () => void
  role: string
  user: any
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { t, tStatus } = useI18n()
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  // Auto-open the module group that matches current route when drawer opens
  useEffect(() => {
    if (!isOpen) return
    const isFms = ["tickets", "dashboard", "assets", "purchase-requests"].some(s => pathname.startsWith(`/forms/maintenance/${s}`))
    if (pathname.startsWith("/business-development")) setExpandedGroup("bd")
    else if (pathname.startsWith("/forms/maintenance") && !isFms) setExpandedGroup("gmp")
    else if (pathname.startsWith("/forms/maintenance")) setExpandedGroup("fms")
    else if (pathname.startsWith("/dashboard/assets")) setExpandedGroup("assets")
    else if (pathname.startsWith("/forms/sales-ordering")) setExpandedGroup("salesOrdering")
    else if (pathname.startsWith("/forms/production") || pathname === "/forms/dashboard") setExpandedGroup("production")
    else if (pathname.startsWith("/forms/warehouse")) setExpandedGroup("warehouse")
    else setExpandedGroup("fms")
  }, [isOpen, pathname])

  const prefetchRoute = useCallback(
    (href: string) => {
      try {
        router.prefetch(href)
      } catch {
        // Ignore
      }
    },
    [router]
  )

  const handleNavigate = (href: string) => {
    if (href !== pathname) setPendingHref(href)
    onClose()
  }

  const isSuperAdmin = role === "SUPERADMIN"
  const userModules = new Set<string>(user?.modules || [])
  const hasAccess = (mod: string) => isSuperAdmin || userModules.has(mod)
  const hasAny = (mods: string[]) => isSuperAdmin || mods.some((m) => userModules.has(m))
  const canSODTab = (tabMod: string) => isSuperAdmin || userModules.has("SALES_ORDERING") || userModules.has(tabMod)

  const quickActions = [
    ...(hasAccess("ASSETS")
      ? [
          {
            label: t("nav.scanAssetQr"),
            href: "/dashboard/assets/audit",
            icon: QrCode,
            color: "from-teal-500 to-emerald-600",
          },
          {
            label: t("nav.addAsset"),
            href: "/dashboard/assets/new",
            icon: PlusCircle,
            color: "from-cyan-500 to-blue-600",
          },
        ]
      : []),
    ...(hasAny(["MAINTENANCE_TICKETS_MANAGE", "MAINTENANCE_DASHBOARD", "FORMS"])
      ? [
          {
            label: t("nav.newFmsJob"),
            href: "/forms/maintenance/tickets/new",
            icon: Wrench,
            color: "from-sky-500 to-indigo-600",
          },
        ]
      : []),
    ...(hasAccess("SECURITY_GATEPASS")
      ? [
          {
            label: t("nav.gateScanner"),
            href: "/forms/warehouse/gatepass/security",
            icon: ShieldCheck,
            color: "from-amber-500 to-orange-600",
          },
        ]
      : []),
  ]

  const groups: DrawerGroup[] = [
    ...(hasAny(["BD_DASHBOARD", "BD_CUSTOMERS_FILING", "BD_PO_SUBMIT", "BD_ORDER_TRACKING", "BD_EXPEDITE_REQUEST", "BD_EXPEDITE_SOD", "BD_ADMIN_CHECK"])
      ? [
          {
            key: "bd",
            title: t("nav.businessDevelopment"),
            icon: Briefcase,
            badgeClass: "bg-teal-500/20 text-teal-300 border-teal-500/30",
            links: [
              ...(hasAny(["BD_DASHBOARD", "BD_ADMIN_CHECK", "BD_PO_SUBMIT", "BD_ORDER_TRACKING"]) ? [{ label: t("nav.bdDashboard"), href: "/business-development" }] : []),
              ...(hasAny(["BD_PO_SUBMIT", "BD_ADMIN_CHECK"]) ? [{ label: t("nav.bdSubmitPo"), href: "/business-development/submit-po" }] : []),
              ...(hasAny(["BD_ORDER_TRACKING", "BD_PO_SUBMIT", "BD_ADMIN_CHECK", "BD_EXPEDITE_SOD"]) ? [{ label: t("nav.bdTracking"), href: "/business-development/tracking" }] : []),
              ...(hasAny(["BD_EXPEDITE_REQUEST", "BD_EXPEDITE_SOD", "BD_ADMIN_CHECK"]) ? [{ label: t("nav.bdExpedite"), href: "/business-development/expedite" }] : []),
              ...(hasAny(["BD_CUSTOMERS_FILING", "BD_ADMIN_CHECK"]) ? [{ label: t("nav.bdCustomers"), href: "/business-development/customers" }] : []),
            ],
          },
        ]
      : []),
    ...(hasAny(["MAINTENANCE_TICKETS_MANAGE", "MAINTENANCE_DASHBOARD", "MAINTENANCE_ASSETS", "MAINTENANCE_TECHNICIAN", "FORMS"])
      ? [
          {
            key: "fms",
            title: t("nav.facilitiesMaintenanceFms"),
            icon: Wrench,
            badgeClass: "bg-sky-500/20 text-sky-300 border-sky-500/30",
            links: [
              ...(hasAccess("MAINTENANCE_TICKETS_MANAGE")
                ? [{ label: t("nav.fmsWorkRequest"), href: "/forms/maintenance/tickets" }]
                : []),
              { label: t("nav.serviceRequest"), href: "/forms/maintenance/tickets/service-requests" },
              ...(hasAny(["MAINTENANCE_DASHBOARD", "MAINTENANCE_TICKETS_MANAGE"])
                ? [{ label: t("nav.fmsInventory"), href: "/forms/maintenance/dashboard" }]
                : []),
              ...(hasAccess("MAINTENANCE_ASSETS")
                ? [{ label: t("nav.fmsAsset"), href: "/forms/maintenance/assets" }]
                : []),
              ...(hasAccess("MAINTENANCE_TICKETS_MANAGE")
                ? [
                    { label: t("nav.qrPoster"), href: "/forms/maintenance/tickets/qr" },
                    { label: t("nav.emailAlerts"), href: "/forms/maintenance/tickets/notifications" },
                  ]
                : []),
            ],
          },
        ]
      : []),
    ...(hasAny(["GMP_FORMS", "GMP_SUMMARY", "GMP_REPORTS", "GMP_STAFF_SETTINGS"])
      ? [
          {
            key: "gmp",
            title: t("nav.gmpQuality"),
            icon: ClipboardCheck,
            badgeClass: "bg-blue-500/20 text-blue-300 border-blue-500/30",
            links: [
              ...(hasAccess("GMP_FORMS") ? [{ label: t("nav.gmpChecklists"), href: "/forms/maintenance" }] : []),
              ...(hasAccess("GMP_SUMMARY") ? [{ label: t("nav.gmpSummary"), href: "/forms/maintenance/summary" }] : []),
              ...(hasAccess("GMP_REPORTS") ? [{ label: t("nav.gmpReports"), href: "/forms/maintenance/reports" }] : []),
              ...(hasAny(["GMP_FORMS", "GMP_SUMMARY", "GMP_REPORTS"]) ? [{ label: t("nav.gmpCompliance"), href: "/forms/maintenance/compliance" }] : []),
              ...(hasAccess("GMP_STAFF_SETTINGS") ? [{ label: t("nav.gmpStaffSettings"), href: "/forms/maintenance/settings/staff" }] : []),
            ],
          },
        ]
      : []),
    ...(hasAccess("ASSETS")
      ? [
          {
            key: "assets",
            title: t("nav.companyAssets"),
            icon: Package,
            badgeClass: "bg-teal-500/20 text-teal-300 border-teal-500/30",
            links: [
              { label: t("nav.dashboard"), href: "/dashboard/assets" },
              { label: t("nav.masterList"), href: "/dashboard/assets/list" },
              { label: t("nav.addAsset"), href: "/dashboard/assets/new" },
              { label: t("nav.scanQrAudit"), href: "/dashboard/assets/audit" },
              { label: t("nav.printQrStickers"), href: "/dashboard/assets/qr" },
              { label: t("nav.assetReport"), href: "/dashboard/assets/report" },
            ],
          },
        ]
      : []),
    ...(hasAny(["SALES_ORDERING", "SALES_ORDERING_DASHBOARD", "SALES_ORDERING_CUSTOMERS", "SALES_ORDERING_DOCUMENTS", "SALES_ORDERING_INTAKE", "SALES_ORDERING_CREDIT_CHECK", "SALES_ORDERING_ORDERS", "SALES_ORDERING_FINANCE"])
      ? [
          {
            key: "salesOrdering",
            title: t("nav.salesOrdering"),
            icon: ShoppingCart,
            badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
            links: [
              ...(canSODTab("SALES_ORDERING_DASHBOARD") ? [{ label: t("nav.dashboard"), href: "/forms/sales-ordering" }] : []),
              ...(canSODTab("SALES_ORDERING_CUSTOMERS") ? [{ label: t("nav.customers"), href: "/forms/sales-ordering/customers" }] : []),
              ...(canSODTab("SALES_ORDERING_DOCUMENTS") ? [{ label: t("nav.documents"), href: "/forms/sales-ordering/documents" }] : []),
              ...(canSODTab("SALES_ORDERING_INTAKE") ? [{ label: t("nav.poUpload"), href: "/forms/sales-ordering/intake" }] : []),
              ...(canSODTab("SALES_ORDERING_CREDIT_CHECK") ? [{ label: t("nav.poSoaCheck"), href: "/forms/sales-ordering/credit-check" }] : []),
              ...(canSODTab("SALES_ORDERING_ORDERS") || hasAccess("SALES_ORDERING_FINANCE") ? [{ label: t("nav.salesOrders"), href: "/forms/sales-ordering/orders" }] : []),
            ],
          },
        ]
      : []),
    ...(hasAny(["FORMS", "PRODUCTION_STOCK", "HANDOVER", "TRANSFER_IN_HISTORY"])
      ? [
          {
            key: "production",
            title: t("nav.production"),
            icon: Factory,
            badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
            links: [
              { label: t("nav.dashboard"), href: "/forms/dashboard" },
              { label: t("nav.formsAndReports"), href: "/forms/production" },
              { label: t("nav.dailyKarLogs"), href: "/forms/production/daily-report" },
              { label: t("nav.handoverForm"), href: "/forms/production/handover/new" },
              { label: t("nav.productionStock"), href: "/forms/production/stock" },
            ],
          },
        ]
      : []),
    ...(hasAny(["WAREHOUSE", "GATEPASS_REQUESTER", "WAREHOUSE_GATEPASS", "SECURITY_GATEPASS", "RAW_MATERIAL_WITHDRAWAL", "PALLET_LEDGER"])
      ? [
          {
            key: "warehouse",
            title: t("nav.warehouseLogistics"),
            icon: Warehouse,
            badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/30",
            links: [
              { label: t("nav.overview"), href: "/forms/warehouse/overview" },
              { label: t("nav.liveInventory"), href: "/forms/warehouse/dashboard" },
              { label: t("nav.distributionDo"), href: "/forms/warehouse/distribution" },
              { label: t("nav.gatepassPlanning"), href: "/forms/warehouse/gatepass" },
              { label: t("nav.securityGate"), href: "/forms/warehouse/gatepass/security" },
              { label: t("nav.materialWithdrawal"), href: "/forms/warehouse/reports/raw-material" },
              { label: t("nav.quarantine"), href: "/forms/warehouse/quarantine" },
            ],
          },
        ]
      : []),
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end print:hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="relative z-10 w-full max-h-[85dvh] bg-slate-900 text-slate-100 rounded-t-3xl border-t border-slate-700/80 shadow-2xl flex flex-col overflow-hidden mobile-safe-bottom"
          >
            {/* Drag Handle + Header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-slate-800 bg-slate-950/70 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-sm shrink-0 shadow-md">
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : "US"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white truncate">{user?.name || t("common.operationalStaff")}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 truncate">
                      {tStatus(user?.role || role)} • {t("common.brandName")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <LanguageSwitcher variant="dark" />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t("nav.closeAppMenu")}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {/* Quick Actions */}
              {quickActions.length > 0 && (
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">
                    {t("nav.quickActions")}
                  </p>
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {quickActions.map((act) => {
                      const ActIcon = act.icon
                      return (
                        <Link
                          key={act.href}
                          href={act.href}
                          prefetch={true}
                          onTouchStart={() => prefetchRoute(act.href)}
                          onClick={() => handleNavigate(act.href)}
                          className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r ${act.color} text-white text-xs font-bold shadow-md`}
                        >
                          <ActIcon className="h-4 w-4 shrink-0" />
                          <span>{act.label}</span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Control Tower Direct Card */}
              <Link
                href="/dashboard"
                prefetch={true}
                onTouchStart={() => prefetchRoute("/dashboard")}
                onClick={() => handleNavigate("/dashboard")}
                className={`flex items-center justify-between px-3.5 py-3 rounded-2xl border transition-all ${
                  pathname === "/dashboard"
                    ? "bg-cyan-600/20 border-cyan-500/40 text-cyan-200"
                    : "bg-slate-800/70 border-slate-800 text-slate-200"
                }`}
              >
                <span className="flex items-center gap-3 text-sm font-bold">
                  <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    <LayoutDashboard className="h-4 w-4" />
                  </span>
                  {t("nav.controlTowerDashboard")}
                </span>
                {pendingHref === "/dashboard" && <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />}
              </Link>

              {/* Module Accordions */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">
                  {t("nav.allModules")}
                </p>
                {groups.map((group) => {
                  const Icon = group.icon
                  const isExpanded = expandedGroup === group.key
                  return (
                    <div
                      key={group.key}
                      className="rounded-2xl bg-slate-800/60 border border-slate-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedGroup(isExpanded ? null : group.key)}
                        className="w-full flex items-center justify-between px-3.5 py-3 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className={`p-2 rounded-xl border ${group.badgeClass}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-sm font-bold text-white truncate">{group.title}</span>
                        </span>
                        <motion.span
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          transition={{ duration: 0.16 }}
                          className="text-slate-400 shrink-0"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="grid grid-cols-2 gap-2 px-3 pb-3 pt-1 border-t border-slate-800/80">
                              {group.links.map((item) => {
                                const active = pathname === item.href
                                return (
                                  <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch={true}
                                    onTouchStart={() => prefetchRoute(item.href)}
                                    onClick={() => handleNavigate(item.href)}
                                    className={`flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                                      active
                                        ? "bg-cyan-600/25 border-cyan-500/40 text-cyan-200 font-bold"
                                        : "bg-slate-900/70 border-slate-800 text-slate-300 hover:text-white"
                                    }`}
                                  >
                                    <span className="truncate">{item.label}</span>
                                    {pendingHref === item.href && (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300 shrink-0" />
                                    )}
                                  </Link>
                                )
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                })}
              </div>

              {/* Admin & Account Footer Actions */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                {isSuperAdmin && (
                  <Link
                    href="/users"
                    prefetch={true}
                    onClick={() => handleNavigate("/users")}
                    className="flex items-center justify-center gap-2 px-3 py-3 rounded-2xl bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700/80"
                  >
                    <Users className="h-4 w-4 text-cyan-400" />
                    {t("nav.users")}
                  </Link>
                )}
                {hasAccess("ORGANIZATION_MANAGE") && (
                  <Link
                    href="/organization"
                    prefetch={true}
                    onClick={() => handleNavigate("/organization")}
                    className="col-span-2 flex items-center justify-center gap-2 px-3 py-3 rounded-2xl bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700/80"
                  >
                    <Network className="h-4 w-4 text-emerald-400" />
                    {t("nav.organization")}
                  </Link>
                )}
                <Link
                  href="/settings"
                  prefetch={true}
                  onClick={() => handleNavigate("/settings")}
                  className="flex items-center justify-center gap-2 px-3 py-3 rounded-2xl bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700/80"
                >
                  <Settings className="h-4 w-4 text-slate-300" />
                  {t("nav.settings")}
                </Link>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className={`${
                    isSuperAdmin ? "col-span-2" : ""
                  } flex items-center justify-center gap-2 px-3 py-3 rounded-2xl bg-rose-500/15 text-rose-300 text-xs font-bold border border-rose-500/30 cursor-pointer`}
                >
                  <LogOut className="h-4 w-4" />
                  {t("nav.signOutTitle")}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
