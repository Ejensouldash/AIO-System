import { getAccessInfo, hasAnyModule, WAREHOUSE_MODULES, type AccessInfo } from "@/lib/access"
import { canManageSalesOrderFinance, canViewSalesOrders, SALES_ORDERING_LEGACY_MODULE } from "@/lib/sales-ordering/access"

/** Who may view a Sales Order's documents (SO PDF, invoice, receipts): SOD + Warehouse. */
export function canViewOrderDocuments(access: AccessInfo) {
  return canViewSalesOrders(access) || hasAnyModule(access, [...WAREHOUSE_MODULES, SALES_ORDERING_LEGACY_MODULE])
}

export async function getOrderDocumentAccess() {
  const access = await getAccessInfo()
  if (!access) return null
  return {
    access,
    canView: canViewOrderDocuments(access),
    canManageFinance: canManageSalesOrderFinance(access),
  }
}

export const FINANCE_MAX_FILE_SIZE = 15 * 1024 * 1024
