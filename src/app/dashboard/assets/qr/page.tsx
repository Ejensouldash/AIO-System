import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { QRStickerPrintClient } from "./QRStickerPrintClient"

export default async function QRStickerPrintPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["ASSETS"])) redirect("/dashboard")

  const [assets, departments] = await Promise.all([
    prisma.asset.findMany({
      include: { department: true, location: true },
      orderBy: { assetTag: "asc" },
    }),
    prisma.department.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ])

  return <QRStickerPrintClient assets={assets} departments={departments} />
}
