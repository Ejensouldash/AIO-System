"use client"

import { Suspense, useEffect, useState, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { Loader2 } from "lucide-react"

function NavigationProgressInner() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [navigating, setNavigating] = useState(false)
  const [showPill, setShowPill] = useState(false)
  const [targetLabel, setTargetLabel] = useState("")
  const [progress, setProgress] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearAllTimers = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (pillTimerRef.current) {
      clearTimeout(pillTimerRef.current)
      pillTimerRef.current = null
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }
  }

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return

      const target = e.target as HTMLElement | null
      const anchor = target?.closest("a") as HTMLAnchorElement | null
      if (!anchor) return

      const href = anchor.getAttribute("href")
      if (!href) return

      if (
        href.startsWith("/") &&
        !href.startsWith("/#") &&
        !href.startsWith("/api/") &&
        !anchor.hasAttribute("download") &&
        anchor.target !== "_blank"
      ) {
        const currentFull = window.location.pathname + window.location.search
        if (href === currentFull) return

        const rawLabel = (anchor.getAttribute("title") || anchor.textContent || "").trim()
        const cleanLabel = rawLabel.replace(/\s+/g, " ").slice(0, 32)

        clearAllTimers()
        setTargetLabel(cleanLabel)
        setNavigating(true)
        setProgress(24)
        document.documentElement.dataset.navigating = "true"

        // Only show floating pill if route takes >110ms (avoids flicker on instant cached routes)
        pillTimerRef.current = setTimeout(() => {
          setShowPill(true)
        }, 110)

        timerRef.current = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 88) {
              if (timerRef.current) clearInterval(timerRef.current)
              return 88
            }
            return prev + (88 - prev) * 0.22
          })
        }, 120)

        // Safety net so overlay can never hang on aborted navigations
        safetyTimerRef.current = setTimeout(() => {
          setNavigating(false)
          setShowPill(false)
          setProgress(0)
          delete document.documentElement.dataset.navigating
        }, 12_000)
      }
    }

    document.addEventListener("click", handleClick, true)
    return () => {
      document.removeEventListener("click", handleClick, true)
      clearAllTimers()
      delete document.documentElement.dataset.navigating
    }
  }, [])

  // Navigation completed
  useEffect(() => {
    if (navigating) {
      clearAllTimers()
      setProgress(100)
      setShowPill(false)
      delete document.documentElement.dataset.navigating

      const timeout = setTimeout(() => {
        setNavigating(false)
        setProgress(0)
        setTargetLabel("")
      }, 220)
      return () => clearTimeout(timeout)
    }
  }, [pathname, searchParams])

  return (
    <>
      {/* Top Glowing Shimmer Progress Bar */}
      {(navigating || progress > 0) && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3.5px] z-[9999] pointer-events-none overflow-hidden print:hidden"
        >
          <div
            className="relative h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-emerald-400 shadow-[0_0_12px_rgba(6,182,212,0.8)] transition-all duration-150 ease-out overflow-hidden"
            style={{ width: `${progress}%` }}
          >
            <div className="progress-bar-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          </div>
        </div>
      )}

      {/* Floating Loading Indicator Pill (appears after 110ms for remote DB routes) */}
      <AnimatePresence>
        {showPill && navigating && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-20 md:bottom-5 right-3.5 md:right-5 z-[9999] pointer-events-none print:hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white shadow-2xl border border-cyan-500/30">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              </span>
              <span className="text-xs font-bold tracking-wide text-slate-100">
                {targetLabel ? `Opening ${targetLabel}...` : "Loading page..."}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  )
}
