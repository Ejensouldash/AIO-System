import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { MaintenanceDashboardClient } from "./MaintenanceDashboardClient"
import { getAccessInfo, hasAnyModule } from "@/lib/access"

export const metadata = {
  title: "FMS Inventory Dashboard",
}

export default async function Page() {
  const session = await auth()
  if (!session) redirect("/login?callbackUrl=/forms/maintenance/dashboard")

  const access = await getAccessInfo()
  if (!access) redirect("/login?callbackUrl=/forms/maintenance/dashboard")

  if (!hasAnyModule(access, ["MAINTENANCE_DASHBOARD", "MAINTENANCE_TICKETS_MANAGE"])) {
    if (access.modules.includes("MAINTENANCE_ASSETS")) {
      redirect("/forms/maintenance/assets")
    }
    redirect("/forms/maintenance/tickets/service-requests")
  }

  const items = await prisma.maintenanceItem.findMany({
    where: {
      OR: [
        { department: { in: ["BOS", "BOM"] } },
        { department: null },
      ],
    },
    orderBy: { name: "asc" },
  })

  // Get recent stock logs (BOS and BOM only)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const recentLogs = await prisma.maintenanceStockLog.findMany({
    where: {
      createdAt: { gte: thirtyDaysAgo },
      OR: [
        { department: { in: ["BOS", "BOM"] } },
        { department: null },
      ],
    },
    include: {
      item: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <MaintenanceDashboardClient 
      initialItems={items}
      initialLogs={recentLogs}
      userName={session.user.name || "Unknown"}
      userModules={access.modules}
      isSuperAdmin={access.isSuperAdmin}
    />
  )
}
