"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { Loader2 } from "lucide-react"
import { useI18n } from "@/components/i18n/I18nProvider"

type PillLink = {
  label: string
  href: string
  exact?: boolean
}

export function MobileModulePills() {
  const pathname = usePathname()
  const { t } = useI18n()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  let pills: PillLink[] = []
  let activeClass = "bg-teal-600 text-white border-teal-600 shadow-sm"

  if (pathname.startsWith("/dashboard/assets")) {
    activeClass = "bg-teal-600 text-white border-teal-600 shadow-sm"
    pills = [
      { label: t("nav.dashboard"), href: "/dashboard/assets", exact: true },
      { label: t("nav.masterList"), href: "/dashboard/assets/list" },
      { label: t("nav.pillAdd"), href: "/dashboard/assets/new" },
      { label: t("nav.scanQr"), href: "/dashboard/assets/audit" },
      { label: t("nav.pillPrintQr"), href: "/dashboard/assets/qr" },
      { label: t("nav.pillReport"), href: "/dashboard/assets/report" },
    ]
  } else if (pathname.startsWith("/forms/production") || pathname === "/forms/dashboard") {
    activeClass = "bg-emerald-600 text-white border-emerald-600 shadow-sm"
    pills = [
      { label: t("nav.dashboard"), href: "/forms/dashboard", exact: true },
      { label: t("nav.formsHome"), href: "/forms/production", exact: true },
      { label: t("nav.pillKarLogs"), href: "/forms/production/daily-report" },
      { label: t("nav.pillHandover"), href: "/forms/production/handover/new" },
      { label: t("nav.pillStock"), href: "/forms/production/stock" },
    ]
  } else if (pathname.startsWith("/forms/warehouse")) {
    activeClass = "bg-amber-600 text-white border-amber-600 shadow-sm"
    pills = [
      { label: t("nav.overview"), href: "/forms/warehouse/overview", exact: true },
      { label: t("nav.pillInventory"), href: "/forms/warehouse/dashboard", exact: true },
      { label: t("nav.pillDo"), href: "/forms/warehouse/distribution" },
      { label: t("nav.pillGatepass"), href: "/forms/warehouse/gatepass", exact: true },
      { label: t("nav.pillSecurity"), href: "/forms/warehouse/gatepass/security" },
      { label: t("nav.pillMaterial"), href: "/forms/warehouse/reports/raw-material" },
      { label: t("nav.quarantine"), href: "/forms/warehouse/quarantine" },
    ]
  }

  if (pills.length === 0) return null

  const current = pendingHref || pathname

  return (
    <div className="md:hidden -mx-3 px-3 mb-4 overflow-x-auto no-scrollbar print:hidden">
      <div className="flex items-center gap-2 min-w-max py-0.5">
        {pills.map((pill) => {
          const isActive = pill.exact
            ? current === pill.href
            : current.startsWith(pill.href)
          const isLoading = pendingHref === pill.href && pathname !== pill.href

          return (
            <Link
              key={pill.href}
              href={pill.href}
              prefetch={true}
              onClick={() => {
                if (pill.href !== pathname) setPendingHref(pill.href)
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                isActive
                  ? activeClass
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
              {pill.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
