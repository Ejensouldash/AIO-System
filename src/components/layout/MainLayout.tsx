import { MobileLayoutWrapper } from "./MobileLayoutWrapper"
import { getAccessInfo } from "@/lib/access"

export async function MainLayout({ children }: { children: React.ReactNode }) {
  // Uses React.cache()-deduped getAccessInfo() so MainLayout and the rendered
  // page share a single auth + user DB lookup per request.
  // Warehouse notifications are fetched non-blockingly on the client by Topbar
  // so root layout never blocks page streaming on a second DB roundtrip.
  const access = await getAccessInfo()

  if (!access) {
    return <>{children}</>
  }

  const freshUser = {
    id: access.userId,
    name: access.name || "Operational Staff",
    role: access.role,
    modules: access.modules,
    branchName: access.branchName,
    unitName: access.unitName,
  }

  return (
    <MobileLayoutWrapper
      role={freshUser.role}
      user={freshUser}
    >
      {children}
    </MobileLayoutWrapper>
  )
}
