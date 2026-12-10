import Link from "next/link"
import { AlertCircle } from "lucide-react"
import { getServerI18n } from "@/lib/i18n/server"

export const dynamic = "force-dynamic"

export default async function NotFound() {
  const { t } = await getServerI18n()

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-red-100 p-4 text-red-600 mb-4">
        <AlertCircle className="h-10 w-10" />
      </div>
      <h1 className="text-3xl font-black text-gray-900 tracking-tight">{t("auth.notFoundTitle")}</h1>
      <p className="mt-2 text-sm text-gray-500 max-w-md">
        {t("auth.notFoundDesc")}
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition"
      >
        {t("auth.returnToDashboard")}
      </Link>
    </div>
  )
}
