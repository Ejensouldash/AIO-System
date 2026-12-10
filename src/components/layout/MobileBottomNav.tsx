"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { useI18n } from "@/components/i18n/I18nProvider"
import {
  LayoutDashboard,
  Wrench,
  Package,
  QrCode,
  ShoppingCart,
  Factory,
  Warehouse,
  LayoutGrid,
  Loader2,
  type LucideIcon,
} from "lucide-react"

type DockItem = {
  id: string
  label: string
  href: string
  icon: LucideIcon
  match: (path: string) => boolean
}

export function MobileBottomNav({
  role,
  user,
  isDrawerOpen,
  onToggleDrawer,
}: {
  role: string
  user: any
  isDrawerOpen: boolean
  onToggleDrawer: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useI18n()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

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

  const isSuperAdmin = role === "SUPERADMIN"
  const userModules = new Set<string>(user?.modules || [])
  const hasAccess = (mod: string) => isSuperAdmin || userModules.has(mod)
  const hasAny = (mods: string[]) => isSuperAdmin || mods.some((m) => userModules.has(m))

  const showFMS = hasAny([
    "MAINTENANCE_TICKETS_MANAGE",
    "MAINTENANCE_DASHBOARD",
    "MAINTENANCE_ASSETS",
    "MAINTENANCE_TECHNICIAN",
    "FORMS",
  ])
  const showAssets = hasAccess("ASSETS")
  const showSOD = hasAny([
    "SALES_ORDERING",
    "SALES_ORDERING_DASHBOARD",
    "SALES_ORDERING_ORDERS",
    "SALES_ORDERING_INTAKE",
  ])
  const showWarehouse = hasAny([
    "WAREHOUSE",
    "WAREHOUSE_GATEPASS",
    "GATEPASS_REQUESTER",
    "SECURITY_GATEPASS",
    "RAW_MATERIAL_WITHDRAWAL",
  ])
  const showProduction = hasAny(["FORMS", "PRODUCTION_STOCK", "HANDOVER"])

  const fmsHref = hasAccess("MAINTENANCE_TICKETS_MANAGE")
    ? "/forms/maintenance/tickets"
    : hasAccess("MAINTENANCE_DASHBOARD")
    ? "/forms/maintenance/dashboard"
    : hasAccess("MAINTENANCE_ASSETS")
    ? "/forms/maintenance/assets"
    : "/forms/maintenance/tickets/service-requests"

  // Build up to 4 smart thumb-reachable primary tabs (+ 5th slot is always Menu drawer)
  const dockTabs: DockItem[] = [
    {
      id: "home",
      label: t("nav.home"),
      href: "/dashboard",
      icon: LayoutDashboard,
      match: (p) => p === "/dashboard",
    },
  ]

  if (showFMS && dockTabs.length < 4) {
    dockTabs.push({
      id: "fms",
      label: t("nav.fms"),
      href: fmsHref,
      icon: Wrench,
      match: (p) => p.startsWith("/forms/maintenance"),
    })
  }

  if (showAssets && dockTabs.length < 4) {
    dockTabs.push({
      id: "assets",
      label: t("nav.assets"),
      href: "/dashboard/assets",
      icon: Package,
      match: (p) => p.startsWith("/dashboard/assets") && !p.startsWith("/dashboard/assets/audit"),
    })
  }

  if (showAssets && dockTabs.length < 4) {
    dockTabs.push({
      id: "scan",
      label: t("nav.scanQr"),
      href: "/dashboard/assets/audit",
      icon: QrCode,
      match: (p) => p.startsWith("/dashboard/assets/audit"),
    })
  } else if (showWarehouse && dockTabs.length < 4) {
    dockTabs.push({
      id: "warehouse",
      label: t("nav.warehouse"),
      href: "/forms/warehouse/overview",
      icon: Warehouse,
      match: (p) => p.startsWith("/forms/warehouse"),
    })
  } else if (showSOD && dockTabs.length < 4) {
    dockTabs.push({
      id: "sales",
      label: t("nav.sales"),
      href: "/forms/sales-ordering",
      icon: ShoppingCart,
      match: (p) => p.startsWith("/forms/sales-ordering"),
    })
  } else if (showProduction && dockTabs.length < 4) {
    dockTabs.push({
      id: "production",
      label: t("nav.production"),
      href: "/forms/dashboard",
      icon: Factory,
      match: (p) => p.startsWith("/forms/production") || p === "/forms/dashboard",
    })
  }

  const activePath = pendingHref || pathname

  return (
    <nav
      aria-label={t("nav.mobileNavigation")}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/92 backdrop-blur-xl border-t border-slate-800/90 shadow-[0_-8px_30px_rgba(15,23,42,0.28)] mobile-safe-bottom print:hidden"
    >
      <div className="grid grid-cols-5 h-16 px-1.5 items-center max-w-lg mx-auto">
        {dockTabs.map((tab) => {
          const Icon = tab.icon
          const active = !isDrawerOpen && tab.match(activePath)
          const loading = pendingHref === tab.href && pathname !== tab.href

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch={true}
              onTouchStart={() => prefetchRoute(tab.href)}
              onClick={() => {
                if (tab.href !== pathname) setPendingHref(tab.href)
                if (isDrawerOpen) onToggleDrawer()
              }}
              className="relative flex flex-col items-center justify-center h-12 rounded-2xl select-none"
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-active-pill"
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-cyan-500/18 border border-cyan-400/25"
                />
              )}
              <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                ) : (
                  <Icon
                    className={`h-5 w-5 transition-colors ${
                      active ? "text-cyan-400" : "text-slate-400"
                    }`}
                  />
                )}
                <span
                  className={`text-[10px] font-bold tracking-tight transition-colors ${
                    active ? "text-cyan-300" : "text-slate-400"
                  }`}
                >
                  {tab.label}
                </span>
              </span>
            </Link>
          )
        })}

        {/* Pad empty slots if a restricted user has fewer than 4 tabs */}
        {Array.from({ length: Math.max(0, 4 - dockTabs.length) }).map((_, idx) => (
          <div key={`spacer-${idx}`} />
        ))}

        {/* 5th Slot: All Modules App Drawer */}
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-expanded={isDrawerOpen}
          className="relative flex flex-col items-center justify-center h-12 rounded-2xl select-none cursor-pointer"
        >
          {isDrawerOpen && (
            <motion.span
              layoutId="mobile-bottom-active-pill"
              transition={{ type: "spring", stiffness: 460, damping: 34 }}
              className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-cyan-500/20 border border-cyan-400/30"
            />
          )}
          <span className="relative z-10 flex flex-col items-center justify-center gap-0.5">
            <LayoutGrid
              className={`h-5 w-5 transition-colors ${
                isDrawerOpen ? "text-cyan-400" : "text-slate-400"
              }`}
            />
            <span
              className={`text-[10px] font-bold tracking-tight transition-colors ${
                isDrawerOpen ? "text-cyan-300" : "text-slate-400"
              }`}
            >
              {t("nav.apps")}
            </span>
          </span>
        </button>
      </div>
    </nav>
  )
}
