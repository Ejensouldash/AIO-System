import { getAccessInfo, hasAnyModule, type AccessInfo } from "@/lib/access"

/** Business Development (core sales) module ids. Same ids as the previous system. */
export const BD_MODULES = {
  dashboard: "BD_DASHBOARD",
  customersFiling: "BD_CUSTOMERS_FILING",
  poSubmit: "BD_PO_SUBMIT",
  orderTracking: "BD_ORDER_TRACKING",
  expediteRequest: "BD_EXPEDITE_REQUEST",
  expediteSod: "BD_EXPEDITE_SOD",
  adminCheck: "BD_ADMIN_CHECK",
} as const

export const ALL_BD_MODULES: string[] = Object.values(BD_MODULES)

export async function getBdAccess() {
  const access = await getAccessInfo()
  if (!access) return null
  if (access.isSuperAdmin || hasAnyModule(access, ALL_BD_MODULES)) return access
  return null
}

const has = (access: AccessInfo | null, mods: string[]) =>
  Boolean(access && (access.isSuperAdmin || hasAnyModule(access, mods)))

/** BD admins (and SuperAdmin) see every BD submission; everyone else sees their own. */
export const canSeeAllBdOrders = (a: AccessInfo | null) => has(a, [BD_MODULES.adminCheck])
export const canViewBdDashboard = (a: AccessInfo | null) =>
  has(a, [BD_MODULES.dashboard, BD_MODULES.adminCheck, BD_MODULES.poSubmit, BD_MODULES.orderTracking])
export const canAccessBdCustomers = (a: AccessInfo | null) => has(a, [BD_MODULES.customersFiling, BD_MODULES.adminCheck])
export const canSubmitBdPo = (a: AccessInfo | null) => has(a, [BD_MODULES.poSubmit, BD_MODULES.adminCheck])
export const canAccessBdTracking = (a: AccessInfo | null) =>
  has(a, [BD_MODULES.orderTracking, BD_MODULES.poSubmit, BD_MODULES.adminCheck, BD_MODULES.expediteSod])
export const canAccessBdExpedite = (a: AccessInfo | null) =>
  has(a, [BD_MODULES.expediteRequest, BD_MODULES.expediteSod, BD_MODULES.adminCheck])
export const canRequestBdExpedite = (a: AccessInfo | null) => has(a, [BD_MODULES.expediteRequest, BD_MODULES.adminCheck])
/** Only SOD decides expedite requests. */
export const canDecideBdExpedite = (a: AccessInfo | null) => has(a, [BD_MODULES.expediteSod])

export function firstBdPath(a: AccessInfo) {
  if (canViewBdDashboard(a)) return "/business-development"
  if (canAccessBdTracking(a)) return "/business-development/tracking"
  if (canAccessBdExpedite(a)) return "/business-development/expedite"
  if (canAccessBdCustomers(a)) return "/business-development/customers"
  return "/dashboard"
}
