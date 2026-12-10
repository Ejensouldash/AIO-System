import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { notFound, redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"
import { AssetDetailClient } from "./AssetDetailClient"

// Cached per-request so generateMetadata and the page body share one query
// instead of each fetching the same asset separately.
const getAsset = cache(async (id: string) => {
  return prisma.asset.findUnique({
    where: { id },
    include: {
      department: true,
      location: true,
      maintenance: {
        orderBy: { date: 'desc' }
      }
    }
  })
})

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ pick }, asset] = await Promise.all([getServerI18n(), getAsset(id)])
  if (!asset) return { title: pick("Not Found", "Tidak Ditemui") }
  return { title: `${asset.name} - ${pick("Asset Details", "Butiran Aset")}` }
}

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["ASSETS"])) redirect("/dashboard")

  const { id } = await params;

  const [asset, departments, locations] = await Promise.all([
    getAsset(id),
    prisma.department.findMany({ orderBy: { name: 'asc' } }),
    prisma.location.findMany({ orderBy: { name: 'asc' } })
  ])

  if (!asset) {
    notFound()
  }

  return (
    <div className="p-4 md:p-8 animate-in fade-in duration-500">
      <AssetDetailClient asset={asset} departments={departments} locations={locations} />
    </div>
  )
}