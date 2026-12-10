import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"
import { DataTable } from "./data-table"

export default async function AssetsListPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["ASSETS"])) redirect("/dashboard")

  const [{ pick }, assets] = await Promise.all([
    getServerI18n(),
    prisma.asset.findMany({
      include: {
        department: true,
        location: true
      },
      orderBy: {
        assetTag: 'asc'
      }
    }),
  ])

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {pick("Master Asset List", "Senarai Induk Aset")}
        </h1>
        <p className="text-slate-500 mt-1">
          {pick("Complete registry of all registered company assets.", "Daftar lengkap semua aset syarikat yang didaftarkan.")}
        </p>
      </div>

      <DataTable initialAssets={assets} />
    </div>
  )
}