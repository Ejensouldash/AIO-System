import { cache } from "react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { isSelectedStaffCurrentUser } from "@/lib/gmpStaff"
import { isAllowedGmpStaffNameFromDb } from "@/lib/gmpStaffServer"

// Dedupes auth() across every call within a single request's render tree.
export const getSession = cache(async () => auth())

export const FORM_MODULES = [
  "FORMS",
  "GMP_FORMS",
  "GMP_REPORTS",
  "GMP_SUMMARY",
  "GMP_STAFF_SETTINGS",
  "RETENTION_SAMPLE_MANAGE",
  "PRODUCTION_STOCK",
  "HANDOVER",
  "TRANSFER_IN_HISTORY",
  "WAREHOUSE",
  "GATEPASS_REQUESTER",
  "WAREHOUSE_GATEPASS",
  "SECURITY_GATEPASS",
  "PALLET_LEDGER",
  "RAW_MATERIAL_WITHDRAWAL",
  "SALES_ORDERING",
  "SALES_ORDERING_DASHBOARD",
  "SALES_ORDERING_CUSTOMERS",
  "SALES_ORDERING_DOCUMENTS",
  "SALES_ORDERING_INTAKE",
  "SALES_ORDERING_CREDIT_CHECK",
  "SALES_ORDERING_ORDERS",
  "SALES_ORDERING_CUSTOMERS_MANAGE",
  "SALES_ORDERING_DOCUMENT_MANAGE",
  "MAINTENANCE_TICKETS_MANAGE",
  "MAINTENANCE_DASHBOARD",
  "MAINTENANCE_INVENTORY_EDIT",
  "MAINTENANCE_ASSETS",
  "MAINTENANCE_TECHNICIAN",
  "MAINTENANCE_PR_APPROVE",
]

export const FMS_MODULES = [
  "MAINTENANCE_TICKETS_MANAGE",
  "MAINTENANCE_DASHBOARD",
  "MAINTENANCE_INVENTORY_EDIT",
  "MAINTENANCE_ASSETS",
  "MAINTENANCE_TECHNICIAN",
  "MAINTENANCE_PR_APPROVE",
]

export const ASSET_MODULES = ["ASSETS"]

/** Branch & Department (Unit) setup. SuperAdmin always has it. */
export const ORGANIZATION_MODULE = "ORGANIZATION_MANAGE"

export const WAREHOUSE_MODULES = [
  "WAREHOUSE",
  "GATEPASS_REQUESTER",
  "WAREHOUSE_GATEPASS",
  "SECURITY_GATEPASS",
  "PALLET_LEDGER",
  "RAW_MATERIAL_WITHDRAWAL",
]

export const SOD_MODULES = [
  "SALES_ORDERING",
  "SALES_ORDERING_DASHBOARD",
  "SALES_ORDERING_CUSTOMERS",
  "SALES_ORDERING_DOCUMENTS",
  "SALES_ORDERING_INTAKE",
  "SALES_ORDERING_CREDIT_CHECK",
  "SALES_ORDERING_ORDERS",
  "SALES_ORDERING_CUSTOMERS_MANAGE",
  "SALES_ORDERING_DOCUMENT_MANAGE",
]

export const PRODUCTION_MODULES = [
  "FORMS",
  "PRODUCTION_STOCK",
  "HANDOVER",
  "TRANSFER_IN_HISTORY",
]

export type AccessInfo = {
  userId: string
  role: string
  isSuperAdmin: boolean
  modules: string[]
  branchName: string | null
  unitId: string | null
  unitName: string | null
  name: string | null
  signatureUrl: string | null
  preferredLocale: string
}

export const getAccessInfo = cache(async (): Promise<AccessInfo | null> => {
  const session = await getSession()
  if (!session?.user?.id) return null

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      role: true,
      modules: true,
      unitId: true,
      signatureUrl: true,
      preferredLocale: true,
      branch: { select: { name: true } },
      unit: { select: { name: true } },
    },
  })

  const isSuperAdmin =
    dbUser?.role === "SUPERADMIN" ||
    dbUser?.unit?.name === "Information Technology" ||
    session.user.role === "SUPERADMIN"

  return {
    userId: session.user.id,
    role: dbUser?.role || session.user.role,
    isSuperAdmin,
    modules: dbUser?.modules || [],
    branchName: dbUser?.branch?.name || (session.user as any).branchName || null,
    unitId: dbUser?.unitId || null,
    unitName: dbUser?.unit?.name || (session.user as any).unitName || null,
    name: dbUser?.name || session.user.name || null,
    signatureUrl: dbUser?.signatureUrl || null,
    preferredLocale: dbUser?.preferredLocale === "ms" ? "ms" : "en",
  }
})

export function hasAnyModule(access: AccessInfo, required: string[]): boolean {
  return access.isSuperAdmin || required.some(m => access.modules.includes(m))
}

export async function getUserModuleAccess(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, modules: true }
  })
  if (!user) return null

  const isSuperAdmin = user.role === "SUPERADMIN"
  const userModules = new Set(user.modules || [])

  return {
    isSuperAdmin,
    hasModule: (mod: string) => isSuperAdmin || userModules.has(mod),
    hasAnyModule: (mods: string[]) => isSuperAdmin || mods.some(m => userModules.has(m)),
  }
}

// ─── GMP & Quality ───────────────────────────────────────────

export const GMP_FORMS_MODULES = ["GMP_FORMS", "MAINTENANCE_FORMS"]
export const GMP_REPORTS_MODULES = ["GMP_REPORTS", "MAINTENANCE_REPORTS"]
export const GMP_SUMMARY_MODULES = ["GMP_SUMMARY", "MAINTENANCE_SUMMARY"]
export const GMP_STAFF_SETTINGS_MODULE = "GMP_STAFF_SETTINGS"
export const GMP_ALL_MODULES = [
  ...GMP_FORMS_MODULES,
  ...GMP_REPORTS_MODULES,
  ...GMP_SUMMARY_MODULES,
  GMP_STAFF_SETTINGS_MODULE,
  "RETENTION_SAMPLE_MANAGE",
  "PALLET_LEDGER",
]

export function canAccessGmpForms(access: AccessInfo | null): boolean {
  if (!access) return false
  return access.isSuperAdmin || hasAnyModule(access, GMP_FORMS_MODULES)
}

export function canAccessGmpReports(access: AccessInfo | null): boolean {
  if (!access) return false
  return access.isSuperAdmin || hasAnyModule(access, GMP_REPORTS_MODULES)
}

export function canAccessGmpSummary(access: AccessInfo | null): boolean {
  if (!access) return false
  return access.isSuperAdmin || hasAnyModule(access, GMP_SUMMARY_MODULES)
}

export function canManageGmpStaffSettings(access: AccessInfo | null): boolean {
  if (!access) return false
  return access.isSuperAdmin || access.modules.includes(GMP_STAFF_SETTINGS_MODULE)
}

/**
 * Shared server-action authorization guard for GMP maintenance forms.
 */
export async function requireGmpFormActionAccess(): Promise<
  { authorized: true; access: AccessInfo } | { authorized: false; error: string }
> {
  const access = await getAccessInfo()
  if (!access) {
    return { authorized: false, error: "Unauthorized. Please log in first." }
  }
  if (!canAccessGmpForms(access)) {
    return { authorized: false, error: "Forbidden: GMP form access required." }
  }
  return { authorized: true, access }
}

/**
 * Shared read guard for GMP form/report actions (allows forms, reports, and summary users).
 */
export async function requireGmpReadAccess(): Promise<
  { authorized: true; access: AccessInfo } | { authorized: false; error: string }
> {
  const access = await getAccessInfo()
  if (!access) {
    return { authorized: false, error: "Unauthorized. Please log in first." }
  }
  if (!canAccessGmpForms(access) && !canAccessGmpReports(access) && !canAccessGmpSummary(access)) {
    return { authorized: false, error: "Forbidden: GMP access required." }
  }
  return { authorized: true, access }
}

const MAX_SIGNATURE_DATA_URI_LENGTH = 3_000_000
const API_SIGNATURE_PATH_REGEX =
  /^\/api\/users\/([^/?#]+)\/signature(?:\?(?:v|t)=([a-zA-Z0-9_-]+))?$/

/**
 * Verifies submitted signature integrity:
 * - Preserves an unchanged persisted DB signature when editing existing records
 * - Accepts manual PNG canvas captures (`data:image/png;base64,...`)
 * - Rejects `/api/users/<id>/signature` profile URLs unless `<id>` matches selected staff
 */
export async function verifySignatureSignerMatchesStaff(
  signatureValue: string | null | undefined,
  staffName: string,
  existingPersistedSignature?: string | null
): Promise<boolean> {
  if (!signatureValue) return false
  const sig = signatureValue.trim()
  if (!sig) return false

  if (existingPersistedSignature && sig === existingPersistedSignature.trim()) {
    return true
  }

  if (sig.startsWith("data:image/png;base64,")) {
    return sig.length <= MAX_SIGNATURE_DATA_URI_LENGTH
  }

  const match = API_SIGNATURE_PATH_REGEX.exec(sig)
  if (!match) return false

  const signerUserId = match[1]
  const signer = await prisma.user.findUnique({
    where: { id: signerUserId },
    select: { name: true },
  })
  if (!signer?.name) return false

  return isSelectedStaffCurrentUser(staffName, signer.name)
}

/**
 * Unified server-side validation for GMP operator attribution & signature binding.
 * Enforces 22-name roster (or DB-loaded legacy fallback on edit) and blocks
 * submitting another colleague's profile signature URL.
 */
export async function validateGmpStaffSubmission(opts: {
  staffName: string | null | undefined
  fieldLabel: string
  signatureValue: string | null | undefined
  requireSignature?: boolean
  existingStaffName?: string | null
  existingSignature?: string | null
}): Promise<{ valid: true; trimmedStaffName: string } | { valid: false; error: string }> {
  const trimmedStaffName = (opts.staffName || "").trim()
  if (!trimmedStaffName) {
    return { valid: false, error: `${opts.fieldLabel} is required.` }
  }

  if (!(await isAllowedGmpStaffNameFromDb(trimmedStaffName, opts.existingStaffName))) {
    return {
      valid: false,
      error: `Invalid ${opts.fieldLabel} selection. Please choose a staff member from the approved dropdown list.`,
    }
  }

  const submittedSig = (opts.signatureValue || "").trim()
  const effectiveSig = submittedSig || (opts.existingSignature || "").trim()
  if (opts.requireSignature !== false && !effectiveSig) {
    return { valid: false, error: "Digital signature is required." }
  }

  if (effectiveSig) {
    const signerValid = await verifySignatureSignerMatchesStaff(
      effectiveSig,
      trimmedStaffName,
      opts.existingSignature
    )
    if (!signerValid) {
      return {
        valid: false,
        error: "Profile signature does not match selected staff name. Please sign manually.",
      }
    }
  }

  return { valid: true, trimmedStaffName }
}
