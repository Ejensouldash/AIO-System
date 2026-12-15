"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, ORGANIZATION_MODULE } from "@/lib/access"
import { getServerI18n } from "@/lib/i18n/server"

type Result = { success: true } | { success: false; error: string }

async function requireOrgAdmin() {
  const access = await getAccessInfo()
  if (!access) return null
  if (!access.isSuperAdmin && !access.modules.includes(ORGANIZATION_MODULE)) return null
  return access
}

function clean(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : ""
}

async function audit(userId: string, userName: string | null, action: string, details: Record<string, unknown>) {
  await prisma.auditLog.create({
    data: { userId, userName: userName || "Admin", action, details: JSON.stringify(details) },
  })
}

function refresh() {
  revalidatePath("/organization")
  revalidatePath("/users")
}

export async function saveBranch(formData: FormData): Promise<Result> {
  const { pick } = await getServerI18n()
  const access = await requireOrgAdmin()
  if (!access) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const id = clean(formData.get("id"))
  const name = clean(formData.get("name"))
  const location = clean(formData.get("location"))
  if (!name) return { success: false, error: pick("Branch name is required.", "Nama cawangan diperlukan.") }

  const duplicate = await prisma.branch.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  })
  if (duplicate) return { success: false, error: pick("A branch with this name already exists.", "Cawangan dengan nama ini sudah wujud.") }

  try {
    if (id) {
      await prisma.branch.update({ where: { id }, data: { name, location: location || null } })
      await audit(access.userId, access.name, "BRANCH_UPDATED", { id, name, location })
    } else {
      const created = await prisma.branch.create({ data: { name, location: location || null } })
      await audit(access.userId, access.name, "BRANCH_CREATED", { id: created.id, name, location })
    }
    refresh()
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : pick("Failed to save branch.", "Gagal menyimpan cawangan.") }
  }
}

export async function deleteBranch(id: string): Promise<Result> {
  const { pick } = await getServerI18n()
  const access = await requireOrgAdmin()
  if (!access) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const branch = await prisma.branch.findUnique({
    where: { id },
    include: { _count: { select: { units: true, users: true } } },
  })
  if (!branch) return { success: false, error: pick("Branch not found.", "Cawangan tidak ditemui.") }
  if (branch._count.users > 0) {
    return {
      success: false,
      error: pick(
        `Cannot delete: ${branch._count.users} user(s) are still assigned to this branch. Move them to another branch first.`,
        `Tidak boleh padam: ${branch._count.users} pengguna masih ditempatkan di cawangan ini. Pindahkan mereka ke cawangan lain dahulu.`,
      ),
    }
  }
  if (branch._count.units > 0) {
    return {
      success: false,
      error: pick(
        `Cannot delete: this branch still has ${branch._count.units} department(s). Delete or move them first.`,
        `Tidak boleh padam: cawangan ini masih mempunyai ${branch._count.units} jabatan. Padam atau pindahkan dahulu.`,
      ),
    }
  }

  await prisma.branch.delete({ where: { id } })
  await audit(access.userId, access.name, "BRANCH_DELETED", { id, name: branch.name })
  refresh()
  return { success: true }
}

export async function saveUnit(formData: FormData): Promise<Result> {
  const { pick } = await getServerI18n()
  const access = await requireOrgAdmin()
  if (!access) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const id = clean(formData.get("id"))
  const name = clean(formData.get("name"))
  const branchId = clean(formData.get("branchId"))
  if (!name) return { success: false, error: pick("Department name is required.", "Nama jabatan diperlukan.") }
  if (!branchId) return { success: false, error: pick("Select a branch for this department.", "Pilih cawangan untuk jabatan ini.") }

  const branch = await prisma.branch.findUnique({ where: { id: branchId }, select: { id: true } })
  if (!branch) return { success: false, error: pick("Branch not found.", "Cawangan tidak ditemui.") }

  const duplicate = await prisma.unit.findFirst({
    where: { branchId, name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  })
  if (duplicate) return { success: false, error: pick("This department already exists in the selected branch.", "Jabatan ini sudah wujud dalam cawangan yang dipilih.") }

  try {
    if (id) {
      const before = await prisma.unit.findUnique({ where: { id }, select: { branchId: true } })
      await prisma.$transaction(async tx => {
        await tx.unit.update({ where: { id }, data: { name, branchId } })
        // Keep users consistent when a department moves to another branch.
        if (before && before.branchId !== branchId) {
          await tx.user.updateMany({ where: { unitId: id }, data: { branchId } })
        }
      })
      await audit(access.userId, access.name, "UNIT_UPDATED", { id, name, branchId })
    } else {
      const created = await prisma.unit.create({ data: { name, branchId } })
      await audit(access.userId, access.name, "UNIT_CREATED", { id: created.id, name, branchId })
    }
    refresh()
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : pick("Failed to save department.", "Gagal menyimpan jabatan.") }
  }
}

export async function deleteUnit(id: string): Promise<Result> {
  const { pick } = await getServerI18n()
  const access = await requireOrgAdmin()
  if (!access) return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const unit = await prisma.unit.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  })
  if (!unit) return { success: false, error: pick("Department not found.", "Jabatan tidak ditemui.") }
  if (unit._count.users > 0) {
    return {
      success: false,
      error: pick(
        `Cannot delete: ${unit._count.users} user(s) are still in this department. Move them first.`,
        `Tidak boleh padam: ${unit._count.users} pengguna masih dalam jabatan ini. Pindahkan mereka dahulu.`,
      ),
    }
  }

  await prisma.unit.delete({ where: { id } })
  await audit(access.userId, access.name, "UNIT_DELETED", { id, name: unit.name })
  refresh()
  return { success: true }
}
