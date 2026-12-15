export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, ORGANIZATION_MODULE } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"
import { OrganizationClient } from "./OrganizationClient"

export default async function OrganizationPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!access.isSuperAdmin && !access.modules.includes(ORGANIZATION_MODULE)) redirect("/dashboard")

  const { pick } = await getServerI18n()

  const [branches, units] = await Promise.all([
    prisma.branch.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { units: true, users: true } } },
    }),
    prisma.unit.findMany({
      orderBy: [{ branch: { name: "asc" } }, { name: "asc" }],
      include: { branch: { select: { name: true } }, _count: { select: { users: true } } },
    }),
  ])

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          {pick("Branches & Departments", "Cawangan & Jabatan")}
        </h1>
        <p className="text-gray-500 mt-1">
          {pick(
            "Set up company branches and the departments / units under each branch. These appear in User Management.",
            "Tetapkan cawangan syarikat dan jabatan / unit di bawah setiap cawangan. Senarai ini dipaparkan dalam Pengurusan Pengguna.",
          )}
        </p>
      </div>

      <OrganizationClient
        branches={branches.map(b => ({
          id: b.id,
          name: b.name,
          location: b.location,
          unitCount: b._count.units,
          userCount: b._count.users,
        }))}
        units={units.map(u => ({
          id: u.id,
          name: u.name,
          branchId: u.branchId,
          branchName: u.branch.name,
          userCount: u._count.users,
        }))}
      />
    </div>
  )
}
