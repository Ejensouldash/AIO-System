"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "./Sidebar"
import { Topbar, type IncomingSalesOrderSummary } from "./Topbar"
import { NavigationProgress } from "./NavigationProgress"
import { PageTransition } from "./PageTransition"
import { MobileBottomNav } from "./MobileBottomNav"
import { MobileAppDrawer } from "./MobileAppDrawer"
import { MobileModulePills } from "./MobileModulePills"

export function MobileLayoutWrapper({
  role,
  user,
  incomingSalesOrders = [],
  children
}: {
  role: string,
  user: any,
  incomingSalesOrders?: IncomingSalesOrderSummary[],
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  const isStandalonePublic =
    pathname?.startsWith("/public/") || pathname?.startsWith("/maintenance/work/")

  useEffect(() => {
    try {
      const saved = localStorage.getItem("aio_sidebar_collapsed")
      if (saved === "true") {
        setIsCollapsed(true)
      }
    } catch {
      // Ignore
    }
  }, [])

  // Close mobile app sheet automatically on route change
  useEffect(() => {
    setIsMobileDrawerOpen(false)
  }, [pathname])

  const handleToggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev
      try {
        localStorage.setItem("aio_sidebar_collapsed", String(next))
      } catch {
        // Ignore
      }
      return next
    })
  }

  if (isStandalonePublic) {
    return (
      <>
        <NavigationProgress />
        {children}
      </>
    )
  }

  return (
    <div className="flex h-[100dvh] print:h-auto print:block overflow-hidden print:overflow-visible bg-gray-50 transition-colors">
      <NavigationProgress />

      {/* Desktop / Landscape Tablet Sidebar (unchanged, hidden on phones <768px) */}
      <div
        className={`hidden md:block shrink-0 print:hidden h-full transition-all duration-300 ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        <Sidebar
          role={role}
          user={user}
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
        />
      </div>

      {/* Main Column */}
      <div className="flex flex-1 flex-col overflow-hidden print:overflow-visible relative print:block w-full min-w-0">
        <div className="print:hidden z-30">
          <Topbar
            user={user}
            onMenuClick={() => setIsMobileDrawerOpen(true)}
            isCollapsed={isCollapsed}
            onToggleCollapse={handleToggleCollapse}
            initialIncomingOrders={incomingSalesOrders}
          />
        </div>
        <main className="app-main-canvas flex-1 overflow-y-auto overflow-x-clip print:overflow-visible px-3 pt-3 pb-24 md:p-6 bg-gray-50 text-gray-900 transition-opacity duration-150 print:p-0 print:bg-white w-full">
          <MobileModulePills />
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* Phone-only Native Bottom Tab Dock & Bottom-Sheet App Drawer (<768px) */}
      <MobileBottomNav
        role={role}
        user={user}
        isDrawerOpen={isMobileDrawerOpen}
        onToggleDrawer={() => setIsMobileDrawerOpen((prev) => !prev)}
      />
      <MobileAppDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        role={role}
        user={user}
      />
    </div>
  )
}
