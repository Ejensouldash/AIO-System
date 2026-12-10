"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"
import { uploadSignatureToR2, deleteSignatureFromR2 } from "@/lib/signature-storage"
import { getServerI18n } from "@/lib/i18n/server"

export async function createUser(formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const role = formData.get("role") as any
  const branchId = formData.get("branchId") as string
  const unitId = formData.get("unitId") as string
  const googleEmail = formData.get("googleEmail") as string
  const plainPassword = formData.get("password") as string || "P@ssword123"

  if (!name || !email) return { success: false, error: pick("Name and email are required", "Nama dan e-mel diperlukan") }

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return { success: false, error: pick("Email already exists in the system", "E-mel sudah wujud dalam sistem") }

    const hashedPassword = await bcrypt.hash(plainPassword, 10)

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || "STAFF",
        branchId: branchId || null,
        unitId: unitId || null,
        googleEmail: googleEmail || null
      }
    })
    
    revalidatePath("/users")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteUser(id: string) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }
  if (session.user.id === id) return { success: false, error: pick("You cannot delete your own active session account.", "Anda tidak boleh memadam akaun sesi aktif anda sendiri.") }

  try {
    // Prevent deletion if operational records exist
    const linkedReports = await prisma.dailyReport.count({ where: { createdById: id } })
    const linkedDOs = await prisma.distributionOrder.count({ where: { createdById: id } })

    if (linkedReports > 0 || linkedDOs > 0) {
      return {
        success: false,
        error: pick(
          `Cannot delete user. They have linked operational records (${linkedReports} production reports, ${linkedDOs} delivery orders).`,
          `Tidak dapat memadam pengguna. Mereka mempunyai rekod operasi terpaut (${linkedReports} laporan pengeluaran, ${linkedDOs} pesanan penghantaran).`
        ),
      }
    }

    await prisma.user.delete({ where: { id } })
    revalidatePath("/users")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateUser(id: string, formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const role = formData.get("role") as any
  const branchId = formData.get("branchId") as string
  const unitId = formData.get("unitId") as string
  const googleEmail = formData.get("googleEmail") as string

  if (!name || !email) return { success: false, error: pick("Name and email are required", "Nama dan e-mel diperlukan") }

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing && existing.id !== id) return { success: false, error: pick("Email already exists in the system", "E-mel sudah wujud dalam sistem") }

    await prisma.user.update({
      where: { id },
      data: {
        name,
        email,
        role: role || "STAFF",
        branchId: branchId || null,
        unitId: unitId || null,
        googleEmail: googleEmail || null
      }
    })
    
    revalidatePath("/users")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function resetUserPassword(id: string, formData: FormData) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  const newPassword = formData.get("newPassword") as string
  if (!newPassword || newPassword.length < 6) return { success: false, error: pick("Password must be at least 6 characters", "Kata laluan mestilah sekurang-kurangnya 6 aksara") }

  try {
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword }
    })
    
    revalidatePath("/users")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function updateUserModules(id: string, modules: string[]) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized", "Tidak dibenarkan") }

  try {
    await prisma.user.update({
      where: { id },
      data: { modules: { set: modules } }
    })
    
    revalidatePath("/users")
    revalidatePath(`/users/${id}/access`)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Superadmin saves or updates a user's digital signature.
 */
export async function saveUserSignature(userId: string, signatureBase64: string) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized: Superadmin access required", "Tidak dibenarkan: Akses Pentadbir Utama diperlukan") }

  if (!userId || !signatureBase64) {
    return { success: false, error: pick("User ID and Signature data are required", "ID Pengguna dan data tandatangan diperlukan") }
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return { success: false, error: pick("User not found", "Pengguna tidak ditemui") }

    // Upload transparent PNG to Cloudflare R2
    const signatureUrl = await uploadSignatureToR2(userId, signatureBase64)

    // Update user record in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        signatureUrl,
        signatureUpdatedAt: new Date()
      }
    })

    revalidatePath("/users")
    return { success: true, signatureUrl }
  } catch (error: any) {
    console.error("Error saving user signature:", error)
    return { success: false, error: error.message || pick("Failed to save signature", "Gagal menyimpan tandatangan") }
  }
}

/**
 * Superadmin removes a user's digital signature.
 */
export async function removeUserSignature(userId: string) {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (session?.user.role !== "SUPERADMIN") return { success: false, error: pick("Unauthorized: Superadmin access required", "Tidak dibenarkan: Akses Pentadbir Utama diperlukan") }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return { success: false, error: pick("User not found", "Pengguna tidak ditemui") }

    // Delete from Cloudflare R2
    await deleteSignatureFromR2(userId)

    // Clear from database
    await prisma.user.update({
      where: { id: userId },
      data: {
        signatureUrl: null,
        signatureUpdatedAt: null
      }
    })

    revalidatePath("/users")
    return { success: true }
  } catch (error: any) {
    console.error("Error removing user signature:", error)
    return { success: false, error: error.message || pick("Failed to remove signature", "Gagal memadam tandatangan") }
  }
}

/**
 * Fetches the signature URL of a specific user.
 */
export async function getUserSignature(userId: string) {
  const { pick } = await getServerI18n()
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, signatureUrl: true, signatureUpdatedAt: true }
    })
    if (!user) return { success: false, error: pick("User not found", "Pengguna tidak ditemui") }
    return { success: true, data: user }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Fetches the currently authenticated user's digital signature for form auto-fills.
 */
export async function getCurrentUserSignature() {
  const { pick } = await getServerI18n()
  const session = await auth()
  if (!session?.user?.id) return { success: false, error: pick("Not authenticated", "Tidak disahkan") }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, signatureUrl: true, signatureUpdatedAt: true }
    })
    return { success: true, data: user }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

