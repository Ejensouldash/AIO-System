"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { AssetStatus, AssetType } from "@prisma/client"
import type { Prisma } from "@prisma/client"
import { uploadMaintenanceItemPhoto } from "@/lib/maintenance-r2"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { MAX_BLANK_QR_BATCH_SIZE } from "@/lib/asset-constants"
import { getServerI18n } from "@/lib/i18n/server"

async function lockAssetTagSequence(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(1747986918, 1)`
}

async function getNextAssetTagInTransaction(tx: Prisma.TransactionClient): Promise<string> {
  const assets = await tx.asset.findMany({
    where: { assetTag: { startsWith: "AST-" } },
    select: { assetTag: true },
  })

  let highestNumber = BigInt(0)
  for (const asset of assets) {
    const match = /^AST-(\d+)$/.exec(asset.assetTag)
    if (!match) continue

    const number = BigInt(match[1])
    if (number > highestNumber) highestNumber = number
  }

  return `AST-${String(highestNumber + BigInt(1)).padStart(4, "0")}`
}

export async function getNextAssetTag(): Promise<string> {
  try {
    const latestAsset = await prisma.asset.findFirst({
      where: {
        assetTag: {
          startsWith: "AST-"
        }
      },
      orderBy: {
        assetTag: "desc"
      }
    })

    let nextNumber = 1
    if (latestAsset) {
      const numPart = latestAsset.assetTag.replace("AST-", "")
      const parsed = parseInt(numPart, 10)
      if (!isNaN(parsed)) {
        nextNumber = parsed + 1
      }
    }

    return `AST-${String(nextNumber).padStart(4, "0")}`
  } catch (err) {
    console.error("Failed to generate next asset tag:", err)
    return `AST-${String(Date.now()).slice(-4)}`
  }
}

export async function generateAssetTag(departmentId: string | null, assetType: string) {
  const { pick } = await getServerI18n()
  try {
    const tag = await getNextAssetTag()
    return { success: true, tag }
  } catch (error: any) {
    console.error("Failed to generate asset tag:", error)
    return { success: false, error: pick("Failed to generate tag", "Gagal menjana tag aset") }
  }
}

export async function createBlankAssetQrs(departmentId: string, quantity: number) {
  const { pick } = await getServerI18n()
  const access = await getAccessInfo()
  if (!access || !hasAnyModule(access, ["ASSETS"])) {
    return { success: false as const, error: pick("Unauthorized", "Tidak dibenarkan") }
  }

  if (!departmentId || typeof departmentId !== "string") {
    return { success: false as const, error: pick("Select a department.", "Sila pilih jabatan.") }
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_BLANK_QR_BATCH_SIZE) {
    return {
      success: false as const,
      error: pick(
        `Quantity must be between 1 and ${MAX_BLANK_QR_BATCH_SIZE}.`,
        `Kuantiti mestilah antara 1 hingga ${MAX_BLANK_QR_BATCH_SIZE}.`
      ),
    }
  }

  try {
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true },
    })
    if (!department) {
      return {
        success: false as const,
        error: pick("The selected department was not found.", "Jabatan yang dipilih tidak ditemui."),
      }
    }

    const createdAssets = await prisma.$transaction(async tx => {
      await lockAssetTagSequence(tx)

      const firstTag = await getNextAssetTagInTransaction(tx)
      let nextNumber = BigInt(firstTag.replace("AST-", ""))
      const tags: string[] = []
      for (let index = 0; index < quantity; index++) {
        tags.push(`AST-${String(nextNumber).padStart(4, "0")}`)
        nextNumber += BigInt(1)
      }

      await tx.asset.createMany({
        data: tags.map(assetTag => ({
          assetTag,
          name: "[Blank QR - Ready to Register]",
          condition: "Unregistered",
          description: "Blank QR code sticker pre-allocated for on-site tagging and registration.",
          departmentId: department.id,
          status: AssetStatus.AVAILABLE,
          type: AssetType.OTHER,
        })),
      })

      return tx.asset.findMany({
        where: { assetTag: { in: tags } },
        include: { department: true, location: true },
        orderBy: { assetTag: "asc" },
      })
    })

    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/list")
    revalidatePath("/dashboard/assets/qr")

    return { success: true as const, assets: createdAssets }
  } catch (error) {
    console.error("Failed to create blank asset QR codes:", error)
    return {
      success: false as const,
      error:
        error instanceof Error
          ? pick(
              `Failed to create blank QR codes: ${error.message}`,
              `Gagal mencipta kod QR kosong: ${error.message}`
            )
          : pick(
              "Failed to create blank QR codes. Please try again.",
              "Gagal mencipta kod QR kosong. Sila cuba lagi."
            ),
    }
  }
}

export async function uploadAssetPhotoAction(formData: FormData): Promise<{ success: boolean; url?: string; error?: string }> {
  const { pick } = await getServerI18n()
  try {
    const file = formData.get("photo") as File
    if (!file) {
      return { success: false, error: pick("No photo file provided.", "Tiada fail gambar diberikan.") }
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const { url } = await uploadMaintenanceItemPhoto(buffer, file.name, file.type || "image/jpeg")

    return { success: true, url }
  } catch (error: any) {
    console.error("Failed to upload asset photo:", error)
    return {
      success: false,
      error: error.message || pick("Failed to upload photo.", "Gagal memuat naik gambar."),
    }
  }
}

export async function createAsset(data: any) {
  const { pick } = await getServerI18n()
  try {
    let status = (data.status as AssetStatus) || AssetStatus.AVAILABLE
    if (!data.status && data.condition) {
      if (data.condition === "Bad") status = AssetStatus.MAINTENANCE
      else if (data.condition === "Unused") status = AssetStatus.RETIRED
    }

    const asset = await prisma.$transaction(async tx => {
      let tag = data.assetTag
      if (!tag) {
        await lockAssetTagSequence(tx)
        tag = await getNextAssetTagInTransaction(tx)
      }

      return tx.asset.create({
        data: {
          assetTag: tag,
          name: data.name,
          brand: data.brand || null,
          model: data.model || null,
          serialNumber: data.serialNumber || null,
          description: data.description || null,
          condition: data.condition || null,
          imageUrl: data.imageUrl || null,
          purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
          price: data.price ? parseFloat(data.price) : null,
          plateNumber: data.plateNumber || null,
          status: status,
          type: (data.type as AssetType) || AssetType.OTHER,
          departmentId: data.departmentId || null,
          locationId: data.locationId || null,
        }
      })
    })

    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/list")
    
    return { success: true, data: asset }
  } catch (error: any) {
    console.error("Failed to create asset:", error)
    if (error.code === 'P2002') {
      return {
        success: false,
        error: pick("Asset Tag already exists in the system.", "Tag Aset sudah wujud dalam sistem."),
      }
    }
    return {
      success: false,
      error: error.message || pick("Failed to create asset", "Gagal mencipta aset"),
    }
  }
}

export async function updateAsset(id: string, data: any) {
  const { pick } = await getServerI18n()
  try {
    let status = data.status as AssetStatus | undefined
    if (!status && data.condition) {
      if (data.condition === "Bad") status = AssetStatus.MAINTENANCE
      else if (data.condition === "Unused") status = AssetStatus.RETIRED
      else if (data.condition === "Good" || data.condition === "Usable") status = AssetStatus.AVAILABLE
    }

    const updateData: any = {
      name: data.name,
      brand: data.brand !== undefined ? data.brand : undefined,
      model: data.model !== undefined ? data.model : undefined,
      serialNumber: data.serialNumber !== undefined ? data.serialNumber : undefined,
      description: data.description !== undefined ? data.description : undefined,
      condition: data.condition !== undefined ? data.condition : undefined,
      imageUrl: data.imageUrl !== undefined ? data.imageUrl : undefined,
      purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : (data.purchaseDate === null ? null : undefined),
      price: data.price !== undefined ? (data.price ? parseFloat(data.price) : null) : undefined,
      plateNumber: data.plateNumber !== undefined ? data.plateNumber : undefined,
      departmentId: data.departmentId !== undefined ? data.departmentId : undefined,
      locationId: data.locationId !== undefined ? data.locationId : undefined,
    }

    if (status) {
      updateData.status = status
    }
    if (data.type) {
      updateData.type = data.type as AssetType
    }

    const asset = await prisma.asset.update({
      where: { id },
      data: updateData
    })

    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/list")
    revalidatePath(`/dashboard/assets/${id}`)
    
    return { success: true, data: asset }
  } catch (error: any) {
    console.error("Failed to update asset:", error)
    return {
      success: false,
      error: error.message || pick("Failed to update asset", "Gagal mengemas kini aset"),
    }
  }
}

export async function deleteAsset(id: string) {
  const { pick } = await getServerI18n()
  try {
    await prisma.asset.delete({
      where: { id }
    })
    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/list")
    return { success: true }
  } catch (error: any) {
    return {
      success: false,
      error: error.message || pick("Failed to delete asset", "Gagal memadam aset"),
    }
  }
}

export async function createAssetDepartment(input: { name: string; code?: string | null }) {
  const { pick } = await getServerI18n()
  const access = await getAccessInfo()
  if (!access || !hasAnyModule(access, ["ASSETS"])) {
    return { success: false as const, error: pick("Unauthorized", "Tidak dibenarkan") }
  }

  const name = input.name?.trim()
  const code = input.code?.trim().toUpperCase() || null
  if (!name) {
    return { success: false as const, error: pick("Department name is required.", "Nama jabatan diperlukan.") }
  }

  try {
    const existingByName = await prisma.department.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    })
    if (existingByName) {
      return {
        success: false as const,
        error: pick(
          `Department "${existingByName.name}" already exists.`,
          `Jabatan "${existingByName.name}" sudah wujud.`
        ),
      }
    }

    if (code) {
      const existingByCode = await prisma.department.findUnique({ where: { code } })
      if (existingByCode) {
        return {
          success: false as const,
          error: pick(
            `Department code "${code}" is already in use by ${existingByCode.name}.`,
            `Kod jabatan "${code}" sudah digunakan oleh ${existingByCode.name}.`
          ),
        }
      }
    }

    const department = await prisma.department.create({
      data: { name, code },
    })

    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/new")
    revalidatePath("/dashboard/assets/list")
    revalidatePath("/dashboard/assets/qr")
    return { success: true as const, data: department }
  } catch (error: any) {
    console.error("Failed to create department:", error)
    return {
      success: false as const,
      error: error.message || pick("Failed to create department.", "Gagal mencipta jabatan."),
    }
  }
}

export async function createAssetLocation(input: {
  name: string
  block?: string | null
  city?: string | null
  state?: string | null
}) {
  const { pick } = await getServerI18n()
  const access = await getAccessInfo()
  if (!access || !hasAnyModule(access, ["ASSETS"])) {
    return { success: false as const, error: pick("Unauthorized", "Tidak dibenarkan") }
  }

  const name = input.name?.trim()
  if (!name) {
    return { success: false as const, error: pick("Location name is required.", "Nama lokasi diperlukan.") }
  }

  try {
    const existing = await prisma.location.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    })
    if (existing) {
      return {
        success: false as const,
        error: pick(
          `Location "${existing.name}" already exists.`,
          `Lokasi "${existing.name}" sudah wujud.`
        ),
      }
    }

    const location = await prisma.location.create({
      data: {
        name,
        block: input.block?.trim() || null,
        city: input.city?.trim() || null,
        state: input.state?.trim() || null,
      },
    })

    revalidatePath("/dashboard/assets")
    revalidatePath("/dashboard/assets/new")
    revalidatePath("/dashboard/assets/list")
    return { success: true as const, data: location }
  } catch (error: any) {
    console.error("Failed to create location:", error)
    return {
      success: false as const,
      error: error.message || pick("Failed to create location.", "Gagal mencipta lokasi."),
    }
  }
}
