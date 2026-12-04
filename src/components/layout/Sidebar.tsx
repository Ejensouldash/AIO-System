"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  LayoutDashboard,
  ShoppingCart,
  Factory,
  Warehouse,
  Users,
  Settings,
  ChevronDown,
  X,
  Package,
  Wrench,
  Loader2,
  type LucideIcon,
} from "lucide-react"

type SubMenuItem = {
  label: string
  href: string
  isActive: (path: string) => boolean
}

type AccordionSection = {
  key: string
  title: string
  href: string
  icon: LucideIcon
  iconColorClass: string
  collapsedActiveBg: string
  subActiveClass: string
  isGroupActive: (path: string) => boolean
  items: SubMenuItem[]
}

export function Sidebar({
  role,
  user,
  onMobileClose,
  isCollapsed,
}: {
  role: string
  user: any
  onMobileClose?: () => void
  isCollapsed?: boolean
  onToggleCollapse?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  const currentPath = pendingHref || pathname

  const isSuperAdmin = role === "SUPERADMIN"
  const userModules = new Set<string>(user?.modules || [])

  const hasAccess = (mod: string) => isSuperAdmin || userModules.has(mod)
  const hasAnyAccess = (mods: string[]) => isSuperAdmin || mods.some((m) => userModules.has(m))

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    salesOrdering: true,
    production: true,
    warehouse: true,
    fms: true,
    assets: true,
  })

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const prefetchRoute = useCallback(
    (href: string) => {
      try {
        router.prefetch(href)
      } catch {
        // Ignore prefetch errors
      }
    },
    [router]
  )

  const handleLinkClick = (href: string) => {
    if (href !== pathname) {
      setPendingHref(href)
    }
    if (onMobileClose) onMobileClose()
  }

  const isPending = (href: string) => pendingHref === href && pathname !== href

  const canSODTab = (tabModule: string) =>
    isSuperAdmin || userModules.has("SALES_ORDERING") || userModules.has(tabModule)

  const sodModules = [
    "SALES_ORDERING",
    "SALES_ORDERING_DASHBOARD",
    "SALES_ORDERING_CUSTOMERS",
    "SALES_ORDERING_DOCUMENTS",
    "SALES_ORDERING_INTAKE",
    "SALES_ORDERING_CREDIT_CHECK",
    "SALES_ORDERING_ORDERS",
  ]

  const showSOD = hasAnyAccess(sodModules)
  const showProduction = hasAnyAccess(["FORMS", "PRODUCTION_STOCK", "HANDOVER", "TRANSFER_IN_HISTORY"])
  const showWarehouse = hasAnyAccess([
    "WAREHOUSE",
    "GATEPASS_REQUESTER",
    "WAREHOUSE_GATEPASS",
    "SECURITY_GATEPASS",
    "RAW_MATERIAL_WITHDRAWAL",
    "PALLET_LEDGER",
  ])
  const showFMS = hasAnyAccess([
    "MAINTENANCE_TICKETS_MANAGE",
    "MAINTENANCE_DASHBOARD",
    "MAINTENANCE_ASSETS",
    "MAINTENANCE_TECHNICIAN",
    "FORMS",
  ])
  const showAssets = hasAccess("ASSETS")

  const fmsEntryHref = hasAccess("MAINTENANCE_TICKETS_MANAGE")
    ? "/forms/maintenance/tickets"
    : hasAccess("MAINTENANCE_DASHBOARD")
    ? "/forms/maintenance/dashboard"
    : hasAccess("MAINTENANCE_ASSETS")
    ? "/forms/maintenance/assets"
    : "/forms/maintenance/tickets/service-requests"

  const sections: AccordionSection[] = [
    ...(showSOD
      ? [
          {
            key: "salesOrdering",
            title: "Sales Ordering",
            href: "/forms/sales-ordering",
            icon: ShoppingCart,
            iconColorClass: "text-cyan-400",
            collapsedActiveBg: "bg-cyan-600 text-white",
            subActiveClass: "bg-cyan-600/30 text-cyan-300 font-bold",
            isGroupActive: (p: string) => p.startsWith("/forms/sales-ordering"),
            items: [
              ...(canSODTab("SALES_ORDERING_DASHBOARD")
                ? [{ label: "Dashboard", href: "/forms/sales-ordering", isActive: (p: string) => p === "/forms/sales-ordering" }]
                : []),
              ...(canSODTab("SALES_ORDERING_CUSTOMERS")
                ? [{ label: "Customers", href: "/forms/sales-ordering/customers", isActive: (p: string) => p.startsWith("/forms/sales-ordering/customers") }]
                : []),
              ...(canSODTab("SALES_ORDERING_DOCUMENTS")
                ? [{ label: "Documents", href: "/forms/sales-ordering/documents", isActive: (p: string) => p.startsWith("/forms/sales-ordering/documents") }]
                : []),
              ...(canSODTab("SALES_ORDERING_INTAKE")
                ? [{ label: "PO Upload", href: "/forms/sales-ordering/intake", isActive: (p: string) => p.startsWith("/forms/sales-ordering/intake") }]
                : []),
              ...(canSODTab("SALES_ORDERING_CREDIT_CHECK")
                ? [{ label: "PO-SOA Check", href: "/forms/sales-ordering/credit-check", isActive: (p: string) => p.startsWith("/forms/sales-ordering/credit-check") }]
                : []),
              ...(canSODTab("SALES_ORDERING_ORDERS")
                ? [{ label: "Sales Orders", href: "/forms/sales-ordering/orders", isActive: (p: string) => p.startsWith("/forms/sales-ordering/orders") }]
                : []),
            ],
          },
        ]
      : []),
    ...(showProduction
      ? [
          {
            key: "production",
            title: "Production",
            href: "/forms/dashboard",
            icon: Factory,
            iconColorClass: "text-emerald-400",
            collapsedActiveBg: "bg-emerald-600 text-white",
            subActiveClass: "bg-emerald-600/30 text-emerald-300 font-bold",
            isGroupActive: (p: string) => p.startsWith("/forms/production") || p === "/forms/dashboard",
            items: [
              { label: "Dashboard", href: "/forms/dashboard", isActive: (p: string) => p === "/forms/dashboard" },
              { label: "Forms Home & Reports", href: "/forms/production", isActive: (p: string) => p === "/forms/production" },
              { label: "Daily KAR Logs", href: "/forms/production/daily-report", isActive: (p: string) => p.startsWith("/forms/production/daily-report") },
              { label: "Handover Form", href: "/forms/production/handover/new", isActive: (p: string) => p.startsWith("/forms/production/handover") },
              { label: "Production Stock", href: "/forms/production/stock", isActive: (p: string) => p.startsWith("/forms/production/stock") },
            ],
          },
        ]
      : []),
    ...(showWarehouse
      ? [
          {
            key: "warehouse",
            title: "Warehouse & Logistics",
            href: "/forms/warehouse/overview",
            icon: Warehouse,
            iconColorClass: "text-amber-400",
            collapsedActiveBg: "bg-amber-600 text-white",
            subActiveClass: "bg-amber-600/30 text-amber-300 font-bold",
            isGroupActive: (p: string) => p.startsWith("/forms/warehouse"),
            items: [
              { label: "Dashboard", href: "/forms/warehouse/overview", isActive: (p: string) => p === "/forms/warehouse/overview" },
              { label: "Live Inventory & Transfers", href: "/forms/warehouse/dashboard", isActive: (p: string) => p === "/forms/warehouse/dashboard" },
              { label: "Distribution Orders (DO)", href: "/forms/warehouse/distribution", isActive: (p: string) => p.startsWith("/forms/warehouse/distribution") },
              {
                label: "Gatepass Planning",
                href: "/forms/warehouse/gatepass",
                isActive: (p: string) =>
                  p === "/forms/warehouse/gatepass" || (p.startsWith("/forms/warehouse/gatepass") && !p.includes("/security")),
              },
              { label: "Security Gate Scanner", href: "/forms/warehouse/gatepass/security", isActive: (p: string) => p.startsWith("/forms/warehouse/gatepass/security") },
              { label: "Material Withdrawal", href: "/forms/warehouse/reports/raw-material", isActive: (p: string) => p.startsWith("/forms/warehouse/reports/raw-material") },
              { label: "Quarantine & Returns", href: "/forms/warehouse/quarantine", isActive: (p: string) => p.startsWith("/forms/warehouse/quarantine") },
            ],
          },
        ]
      : []),
    ...(showFMS
      ? [
          {
            key: "fms",
            title: "Facilities Maintenance",
            href: fmsEntryHref,
            icon: Wrench,
            iconColorClass: "text-sky-400",
            collapsedActiveBg: "bg-sky-600 text-white",
            subActiveClass: "bg-sky-600/30 text-sky-300 font-bold",
            isGroupActive: (p: string) => p.startsWith("/forms/maintenance"),
            items: [
              ...(hasAccess("MAINTENANCE_TICKETS_MANAGE")
                ? [
                    {
                      label: "FMS Work Request",
                      href: "/forms/maintenance/tickets",
                      isActive: (p: string) =>
                        p.startsWith("/forms/maintenance/tickets") &&
                        !p.startsWith("/forms/maintenance/tickets/service-requests") &&
                        !p.startsWith("/forms/maintenance/tickets/notifications"),
                    },
                  ]
                : []),
              {
                label: "Service Request",
                href: "/forms/maintenance/tickets/service-requests",
                isActive: (p: string) => p.startsWith("/forms/maintenance/tickets/service-requests"),
              },
              ...(hasAnyAccess(["MAINTENANCE_DASHBOARD", "MAINTENANCE_TICKETS_MANAGE"])
                ? [
                    {
                      label: "FMS Inventory",
                      href: "/forms/maintenance/dashboard",
                      isActive: (p: string) => p.startsWith("/forms/maintenance/dashboard"),
                    },
                  ]
                : []),
              ...(hasAccess("MAINTENANCE_ASSETS")
                ? [
                    {
                      label: "FMS Asset",
                      href: "/forms/maintenance/assets",
                      isActive: (p: string) => p.startsWith("/forms/maintenance/assets"),
                    },
                  ]
                : []),
              ...(hasAccess("MAINTENANCE_TICKETS_MANAGE")
                ? [
                    {
                      label: "Email Alerts & Outbox",
                      href: "/forms/maintenance/tickets/notifications",
                      isActive: (p: string) => p.startsWith("/forms/maintenance/tickets/notifications"),
                    },
                  ]
                : []),
            ],
          },
        ]
      : []),
    ...(showAssets
      ? [
          {
            key: "assets",
            title: "Assets",
            href: "/dashboard/assets",
            icon: Package,
            iconColorClass: "text-teal-400",
            collapsedActiveBg: "bg-teal-600 text-white",
            subActiveClass: "bg-teal-600/30 text-teal-300 font-bold",
            isGroupActive: (p: string) => p.startsWith("/dashboard/assets"),
            items: [
              { label: "Dashboard", href: "/dashboard/assets", isActive: (p: string) => p === "/dashboard/assets" },
              { label: "Master List", href: "/dashboard/assets/list", isActive: (p: string) => p.startsWith("/dashboard/assets/list") },
              { label: "Add Asset", href: "/dashboard/assets/new", isActive: (p: string) => p.startsWith("/dashboard/assets/new") },
              { label: "Scan QR & Audit", href: "/dashboard/assets/audit", isActive: (p: string) => p.startsWith("/dashboard/assets/audit") },
              {
                label: "Print QR Stickers",
                href: "/dashboard/assets/qr",
                isActive: (p: string) => p.startsWith("/dashboard/assets/qr") || p.startsWith("/dashboard/assets/print-qr"),
              },
              { label: "Asset Report", href: "/dashboard/assets/report", isActive: (p: string) => p.startsWith("/dashboard/assets/report") },
            ],
          },
        ]
      : []),
  ]

  return (
    <aside className={`h-full bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-all duration-300 ${isCollapsed ? "w-20" : "w-64"}`}>
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-slate-950">
        {!isCollapsed ? (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-base shadow-sm">
              A
            </div>
            <div>
              <h1 className="font-black text-base tracking-tight text-white">AIO System</h1>
              <p className="text-[10px] uppercase font-bold tracking-widest text-cyan-400">Operations</p>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-base">
              A
            </div>
          </div>
        )}

        {onMobileClose && (
          <button
            onClick={onMobileClose}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-md"
            aria-label="Close Sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {/* Control Tower Dashboard */}
        <Link
          href="/dashboard"
          prefetch={true}
          onMouseEnter={() => prefetchRoute("/dashboard")}
          onClick={() => handleLinkClick("/dashboard")}
          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            currentPath === "/dashboard"
              ? "bg-cyan-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
          title="Control Tower"
        >
          <span className="flex items-center gap-3 min-w-0">
            <LayoutDashboard className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span className="truncate">Control Tower</span>}
          </span>
          {!isCollapsed && isPending("/dashboard") && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-white shrink-0" />
          )}
        </Link>

        {/* Animated Module Accordions */}
        {sections.map((section) => {
          const Icon = section.icon
          const isOpen = !!openSections[section.key]
          const groupActive = section.isGroupActive(currentPath)

          return (
            <div key={section.key}>
              {!isCollapsed ? (
                <>
                  <div
                    className={`flex items-center justify-between rounded-xl transition-all ${
                      groupActive
                        ? "bg-slate-800/90 text-white"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <Link
                      href={section.href}
                      prefetch={true}
                      onMouseEnter={() => prefetchRoute(section.href)}
                      onClick={() => handleLinkClick(section.href)}
                      className="flex-1 flex items-center gap-3 px-3 py-2.5 text-sm font-semibold min-w-0"
                      title={section.title}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${section.iconColorClass}`} />
                      <span className="truncate">{section.title}</span>
                      {isPending(section.href) && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300 shrink-0 ml-auto" />
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleSection(section.key)
                      }}
                      className="p-2.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                      aria-label={`Toggle ${section.title} submenu`}
                    >
                      <motion.span
                        animate={{ rotate: isOpen ? 0 : -90 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="block"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </motion.span>
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="ml-7 mt-1 space-y-1 border-l-2 border-slate-800 pl-2">
                          {section.items.map((item) => {
                            const active = item.isActive(currentPath)
                            const loadingThis = isPending(item.href)
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                prefetch={true}
                                onMouseEnter={() => prefetchRoute(item.href)}
                                onClick={() => handleLinkClick(item.href)}
                                className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                  active
                                    ? section.subActiveClass
                                    : "text-slate-400 hover:text-white hover:bg-slate-800/50 hover:translate-x-0.5"
                                }`}
                              >
                                <span className="truncate">{item.label}</span>
                                {loadingThis && (
                                  <Loader2 className="h-3 w-3 animate-spin text-cyan-300 shrink-0" />
                                )}
                              </Link>
                            )
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <Link
                  href={section.href}
                  prefetch={true}
                  onMouseEnter={() => prefetchRoute(section.href)}
                  onClick={() => handleLinkClick(section.href)}
                  className={`flex justify-center py-2.5 rounded-xl transition ${
                    groupActive
                      ? section.collapsedActiveBg
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                  title={section.title}
                >
                  {isPending(section.href) ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </Link>
              )}
            </div>
          )
        })}

        <div className="my-2 border-t border-slate-800/80" />

        {/* Administration: Users (SuperAdmin only) */}
        {isSuperAdmin && (
          <Link
            href="/users"
            prefetch={true}
            onMouseEnter={() => prefetchRoute("/users")}
            onClick={() => handleLinkClick("/users")}
            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              currentPath.startsWith("/users")
                ? "bg-cyan-600 text-white shadow-sm"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
            title="User Management"
          >
            <span className="flex items-center gap-3 min-w-0">
              <Users className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span className="truncate">User Management</span>}
            </span>
            {!isCollapsed && isPending("/users") && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-white shrink-0" />
            )}
          </Link>
        )}

        {/* Settings */}
        <Link
          href="/settings"
          prefetch={true}
          onMouseEnter={() => prefetchRoute("/settings")}
          onClick={() => handleLinkClick("/settings")}
          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            currentPath.startsWith("/settings")
              ? "bg-cyan-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
          title="Settings"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Settings className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span className="truncate">Settings</span>}
          </span>
          {!isCollapsed && isPending("/settings") && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-white shrink-0" />
          )}
        </Link>
      </nav>

      {/* User Footer Profile */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-cyan-700/50 border border-cyan-500/40 flex items-center justify-center font-bold text-cyan-200 text-xs shrink-0">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : "US"}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user?.name || "Operational Staff"}</p>
              <p className="text-[10px] text-cyan-400 font-semibold truncate">{user?.role || "STAFF"}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
