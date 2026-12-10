"use client"

import { Globe, Loader2 } from "lucide-react"
import { useI18n } from "./I18nProvider"
import type { Locale } from "@/lib/i18n/config"

interface LanguageSwitcherProps {
  variant?: "topbar" | "standalone" | "dark" | "settings"
  className?: string
}

export function LanguageSwitcher({
  variant = "topbar",
  className = "",
}: LanguageSwitcherProps) {
  const { locale, setLocale, isSwitching, t } = useI18n()

  const options: { code: Locale; short: string; label: string }[] = [
    { code: "en", short: "EN", label: t("common.english") },
    { code: "ms", short: "BM", label: t("common.bahasaMalaysia") },
  ]

  if (variant === "settings") {
    return (
      <div className={`grid grid-cols-2 gap-3 max-w-md ${className}`} role="group" aria-label={t("common.switchLanguage")}>
        {options.map((opt) => {
          const active = locale === opt.code
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code)}
              aria-pressed={active}
              className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? "bg-zinc-900 text-white border-zinc-900 shadow-sm"
                  : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-white hover:border-zinc-300"
              }`}
            >
              <div>
                <p className="text-xs font-black uppercase tracking-wider">{opt.short}</p>
                <p className={`text-xs font-medium mt-0.5 ${active ? "text-zinc-300" : "text-zinc-500"}`}>
                  {opt.label}
                </p>
              </div>
              {active && isSwitching ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400 shrink-0" />
              ) : (
                <span
                  className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                    active ? "bg-cyan-400" : "bg-zinc-300"
                  }`}
                />
              )}
            </button>
          )
        })}
      </div>
    )
  }

  if (variant === "dark") {
    return (
      <div
        role="group"
        aria-label={t("common.switchLanguage")}
        className={`inline-flex items-center gap-0.5 rounded-xl bg-slate-800/90 border border-slate-700/80 p-0.5 ${className}`}
      >
        <span className="pl-1.5 pr-1 text-slate-400 flex items-center" aria-hidden="true">
          {isSwitching ? <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" /> : <Globe className="h-3.5 w-3.5" />}
        </span>
        {options.map((opt) => {
          const active = locale === opt.code
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code)}
              aria-pressed={active}
              title={opt.label}
              className={`px-2 py-1 rounded-lg text-[11px] font-black tracking-wide transition-all cursor-pointer ${
                active
                  ? "bg-cyan-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {opt.short}
            </button>
          )
        })}
      </div>
    )
  }

  // Default "topbar" and "standalone" compact pill
  const containerClasses =
    variant === "standalone"
      ? "inline-flex items-center gap-0.5 rounded-full bg-white/95 backdrop-blur border border-slate-200 shadow-sm p-0.5"
      : "inline-flex items-center gap-0.5 rounded-full bg-slate-100 border border-slate-200/90 p-0.5"

  return (
    <div
      role="group"
      aria-label={t("common.switchLanguage")}
      title={t("common.switchLanguage")}
      className={`${containerClasses} ${className}`}
    >
      <span className="pl-1.5 pr-0.5 text-slate-500 hidden sm:flex items-center" aria-hidden="true">
        {isSwitching ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600" />
        ) : (
          <Globe className="h-3.5 w-3.5" />
        )}
      </span>
      {options.map((opt) => {
        const active = locale === opt.code
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            aria-pressed={active}
            title={opt.label}
            className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-black tracking-wide transition-all cursor-pointer select-none ${
              active
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {opt.short}
          </button>
        )
      })}
    </div>
  )
}
