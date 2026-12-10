import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"
import { AssetForm } from "./AssetForm"

export async function generateMetadata() {
  const { pick } = await getServerI18n()
  return {
    title: pick("New Asset - AIO System", "Aset Baru - AIO System"),
  }
}

export default async function NewAssetPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["ASSETS"])) redirect("/dashboard")

  const [{ pick }, departments, locations] = await Promise.all([
    getServerI18n(),
    prisma.department.findMany({ orderBy: { name: 'asc' } }),
    prisma.location.findMany({ orderBy: { name: 'asc' } }),
  ])

  return (
    <div className="p-4 md:p-8 animate-in fade-in duration-500">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-black text-slate-900 mb-6 tracking-tight">
          {pick("Register New Asset", "Daftar Aset Baru")}
        </h1>
        <AssetForm departments={departments} locations={locations} />
      </div>
    </div>
  )
}