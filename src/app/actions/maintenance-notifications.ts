"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { MaintenanceTicketType } from "@prisma/client"
import { retryOutboxNotification } from "@/lib/maintenance-outbox"
import { getServerI18n } from "@/lib/i18n/server"

/**
 * Fetch all configured notification recipients without side-effect mutations.
 */
export async function getMaintenanceNotificationRecipients() {
  const session = await auth()
  if (!session) return []

  const recipients = await prisma.maintenanceNotificationRecipient.findMany({
    orderBy: { createdAt: "asc" },
  })

  return recipients
}

/**
 * Resolves active notification recipients for a given category.
 * If no recipients are configured yet, returns safe plant defaults.
 */
export async function getActiveMaintenanceNotificationEmails(
  ticketType: MaintenanceTicketType
): Promise<string[]> {
  try {
    const recipients = await prisma.maintenanceNotificationRecipient.findMany({
      where: {
        isEnabled: true,
        OR: [
          { ticketType: null },
          { ticketType: ticketType },
        ],
      },
    })

    if (recipients.length === 0) {
      return []
    }

    return Array.from(new Set(recipients.map((r) => r.email.trim().toLowerCase())))
  } catch (err) {
    console.error("getActiveMaintenanceNotificationEmails error:", err)
    return []
  }
}

/**
 * Create a new notification recipient.
 */
export async function createMaintenanceNotificationRecipient(formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { success: false, error: pick("Unauthorized. Insufficient permissions.", "Tidak dibenarkan. Kebenaran tidak mencukupi.") }
  }

  const name = (formData.get("name") as string)?.trim()
  const email = (formData.get("email") as string)?.trim().toLowerCase()
  const ticketTypeRaw = (formData.get("ticketType") as string)?.trim()
  const isEnabled = formData.get("isEnabled") === "true" || formData.get("isEnabled") === "on"

  if (!name || !email) {
    return { success: false, error: pick("Name and Email are required.", "Nama dan E-mel diperlukan.") }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { success: false, error: pick("Invalid email format.", "Format e-mel tidak sah.") }
  }

  const ticketType = ticketTypeRaw && ticketTypeRaw !== "ALL"
    ? (ticketTypeRaw as MaintenanceTicketType)
    : null

  try {
    const recipient = await prisma.maintenanceNotificationRecipient.create({
      data: {
        name,
        email,
        ticketType,
        isEnabled,
      },
    })

    revalidatePath("/forms/maintenance/tickets/notifications")
    return { success: true, recipient }
  } catch (err: any) {
    console.error("createMaintenanceNotificationRecipient error:", err)
    return { success: false, error: err.message || pick("Failed to create recipient.", "Gagal mencipta penerima.") }
  }
}

/**
 * Update an existing notification recipient.
 */
export async function updateMaintenanceNotificationRecipient(id: string, formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { success: false, error: pick("Unauthorized. Insufficient permissions.", "Tidak dibenarkan. Kebenaran tidak mencukupi.") }
  }

  const name = (formData.get("name") as string)?.trim()
  const email = (formData.get("email") as string)?.trim().toLowerCase()
  const ticketTypeRaw = (formData.get("ticketType") as string)?.trim()
  const isEnabled = formData.get("isEnabled") === "true" || formData.get("isEnabled") === "on"

  if (!name || !email) {
    return { success: false, error: pick("Name and Email are required.", "Nama dan E-mel diperlukan.") }
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { success: false, error: pick("Invalid email format.", "Format e-mel tidak sah.") }
  }

  const ticketType = ticketTypeRaw && ticketTypeRaw !== "ALL"
    ? (ticketTypeRaw as MaintenanceTicketType)
    : null

  try {
    const recipient = await prisma.maintenanceNotificationRecipient.update({
      where: { id },
      data: {
        name,
        email,
        ticketType,
        isEnabled,
      },
    })

    revalidatePath("/forms/maintenance/tickets/notifications")
    return { success: true, recipient }
  } catch (err: any) {
    console.error("updateMaintenanceNotificationRecipient error:", err)
    return { success: false, error: err.message || pick("Failed to update recipient.", "Gagal mengemas kini penerima.") }
  }
}

/**
 * Toggle recipient active state.
 */
export async function toggleMaintenanceNotificationRecipient(id: string, isEnabled: boolean) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { success: false, error: pick("Unauthorized. Insufficient permissions.", "Tidak dibenarkan. Kebenaran tidak mencukupi.") }
  }

  try {
    const recipient = await prisma.maintenanceNotificationRecipient.update({
      where: { id },
      data: { isEnabled },
    })

    revalidatePath("/forms/maintenance/tickets/notifications")
    return { success: true, recipient }
  } catch (err: any) {
    console.error("toggleMaintenanceNotificationRecipient error:", err)
    return { success: false, error: err.message || pick("Failed to toggle status.", "Gagal menukar status.") }
  }
}

/**
 * Delete a recipient.
 */
export async function deleteMaintenanceNotificationRecipient(id: string) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { success: false, error: pick("Unauthorized. Insufficient permissions.", "Tidak dibenarkan. Kebenaran tidak mencukupi.") }
  }

  try {
    await prisma.maintenanceNotificationRecipient.delete({
      where: { id },
    })

    revalidatePath("/forms/maintenance/tickets/notifications")
    return { success: true }
  } catch (err: any) {
    console.error("deleteMaintenanceNotificationRecipient error:", err)
    return { success: false, error: err.message || pick("Failed to delete recipient.", "Gagal memadam penerima.") }
  }
}

/**
 * Outbox & Notification Monitoring Actions with Pagination
 * Explicitly excludes heavy HTML email content to save egress and database bandwidth.
 */
export async function getMaintenanceOutboxPaginated(page = 1, pageSize = 5) {
  const session = await auth()
  if (!session) {
    return { items: [], totalCount: 0, totalPages: 0, currentPage: page }
  }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { items: [], totalCount: 0, totalPages: 0, currentPage: page }
  }

  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, Math.min(50, pageSize))
  const skip = (safePage - 1) * safePageSize

  try {
    const [totalCount, rawItems] = await Promise.all([
      prisma.maintenanceNotificationOutbox.count(),
      prisma.maintenanceNotificationOutbox.findMany({
        skip,
        take: safePageSize,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          ticketId: true,
          to: true,
          subject: true,
          status: true,
          error: true,
          attempts: true,
          sentAt: true,
          createdAt: true,
          // heavy html is omitted to minimize egress
        },
      }),
    ])

    const totalPages = Math.ceil(totalCount / safePageSize)

    return {
      items: rawItems,
      totalCount,
      totalPages,
      currentPage: safePage,
    }
  } catch (err: any) {
    console.error("getMaintenanceOutboxPaginated error:", err)
    return { items: [], totalCount: 0, totalPages: 0, currentPage: page }
  }
}

export async function getMaintenanceOutboxItems(limit = 5) {
  const session = await auth()
  if (!session) return []

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return []
  }

  return prisma.maintenanceNotificationOutbox.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      ticketId: true,
      to: true,
      subject: true,
      status: true,
      error: true,
      attempts: true,
      sentAt: true,
      createdAt: true,
    },
  })
}

export async function retryMaintenanceOutboxEmailAction(outboxId: string) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const access = await getAccessInfo()
  if (!access || (!access.isSuperAdmin && !hasAnyModule(access, ["MAINTENANCE_TICKETS_MANAGE"]))) {
    return { success: false, error: pick("Unauthorized. Insufficient permissions.", "Tidak dibenarkan. Kebenaran tidak mencukupi.") }
  }

  const res = await retryOutboxNotification(outboxId)
  revalidatePath("/forms/maintenance/tickets/notifications")
  return res
}
