"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { DOStatus, ReturnReason, ReturnStatus, TransferStatus } from "@prisma/client"
import { getServerI18n } from "@/lib/i18n/server"

export async function receiveProductionTransfer(transferId: string, receivedById: string) {
  const { pick } = await getServerI18n()
  try {
    const transfer = await prisma.productionTransfer.findUnique({
      where: { id: transferId }
    })

    if (!transfer) {
      return { success: false, error: pick("Transfer not found", "Pindahan tidak ditemui") }
    }

    if (transfer.status === "RECEIVED") {
      return { success: false, error: pick("Transfer already received", "Pindahan telah pun diterima") }
    }

    await prisma.$transaction(async (tx) => {
      // 1. Update Transfer Status
      await tx.productionTransfer.update({
        where: { id: transferId },
        data: {
          status: "RECEIVED",
          receivedById: receivedById,
          receivedAt: new Date(),
        }
      })

      // 2. Upsert InventoryBatch
      await tx.inventoryBatch.upsert({
        where: { sku_batchNumber: { sku: transfer.sku, batchNumber: transfer.batchNumber } },
        create: {
          batchNumber: transfer.batchNumber,
          sku: transfer.sku,
          totalQtyIn: transfer.qtyProduced,
          availableBalance: transfer.qtyProduced,
        },
        update: {
          totalQtyIn: { increment: transfer.qtyProduced },
          availableBalance: { increment: transfer.qtyProduced },
        }
      })
    })

    revalidatePath("/forms/warehouse/dashboard")
    return { success: true }
  } catch (error: any) {
    console.error("Failed to receive transfer:", error)
    return { success: false, error: error.message }
  }
}

import { resolveSkuPrice } from "@/lib/pricing/skuPricing"

export type DOLineItemData = {
  sku: string
  batchNumber: string
  qtySent: number
  unitPrice?: number | null
  lineTotal?: number | null
}

export type DOData = {
  distributionDate: string
  destination: string
  customerId?: string | null
  soId?: string | null
  totalAmount?: number | null
  distributionMethod: string
  sponsorshipDetails?: string | null
  vehicleNo?: string | null
  driverName?: string | null
  createdById: string
  items: DOLineItemData[]
}

export async function createDistributionOrder(data: DOData) {
  const { pick } = await getServerI18n()
  if (data.soId) {
    // Finance gate: a DO may only be created for an SO Finance has released.
    const so = await prisma.salesOrder.findUnique({ where: { id: data.soId }, select: { status: true, internalSoNo: true } })
    if (!so) return { success: false, error: pick("Sales Order not found.", "Pesanan Jualan tidak ditemui.") }
    if (so.status !== "SUBMITTED_TO_WAREHOUSE") {
      return {
        success: false,
        error: pick(
          `${so.internalSoNo} is not released to the warehouse yet (invoice / payment pending).`,
          `${so.internalSoNo} belum dilepaskan ke gudang (invois / bayaran belum selesai).`,
        ),
      }
    }
  }
  try {
    await prisma.$transaction(async (tx) => {
      // Generate DO Number logic (e.g. DO-YYYYMMDD-XXXX)
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      const count = await tx.distributionOrder.count({
        where: { doNumber: { startsWith: `DO-${dateStr}` } }
      })
      const doNumber = `DO-${dateStr}-${(count + 1).toString().padStart(4, "0")}`

      // Resolve pricing for each line item
      let calculatedDoTotal = 0
      const processedItems = await Promise.all(
        data.items.map(async (item) => {
          let price = item.unitPrice
          if (price === undefined || price === null) {
            const resolved = await resolveSkuPrice(data.customerId, item.sku)
            price = resolved.unitPrice
          }
          const lineTotal = item.lineTotal !== undefined && item.lineTotal !== null
            ? item.lineTotal
            : Math.round(item.qtySent * price * 100) / 100
          calculatedDoTotal += lineTotal
          return {
            sku: item.sku,
            batchNumber: item.batchNumber,
            qtySent: item.qtySent,
            unitPrice: price,
            lineTotal,
          }
        })
      )

      // 1. Create DistributionOrder
      const distOrder = await tx.distributionOrder.create({
        data: {
          doNumber,
          distributionDate: new Date(data.distributionDate),
          destination: data.destination,
          customerId: data.customerId || null,
          salesOrderId: data.soId || null,
          totalAmount: data.totalAmount !== undefined && data.totalAmount !== null
            ? data.totalAmount
            : Math.round(calculatedDoTotal * 100) / 100,
          distributionMethod: data.distributionMethod,
          sponsorshipDetails: data.sponsorshipDetails || null,
          vehicleNo: data.vehicleNo || null,
          driverName: data.driverName || null,
          createdById: data.createdById,
          status: "SHIPPED", // Immediately shipped out based on requirements
          items: {
            create: processedItems.map(item => ({
              sku: item.sku,
              batchNumber: item.batchNumber,
              qtySent: item.qtySent,
              unitPrice: item.unitPrice,
              lineTotal: item.lineTotal,
            }))
          }
        }
      })

      // 2. Decrement InventoryBatch
      for (const item of data.items) {
        const batch = await tx.inventoryBatch.findUnique({
          where: { sku_batchNumber: { sku: item.sku, batchNumber: item.batchNumber } }
        })

        if (!batch) {
          throw new Error(pick(`Batch ${item.batchNumber} not found in inventory.`, `Batch ${item.batchNumber} tidak ditemui dalam inventori.`))
        }

        if (batch.availableBalance < item.qtySent) {
          throw new Error(
            pick(
              `Insufficient balance for batch ${item.batchNumber}. Available: ${batch.availableBalance}, Requested: ${item.qtySent}`,
              `Baki tidak mencukupi untuk batch ${item.batchNumber}. Tersedia: ${batch.availableBalance}, Diminta: ${item.qtySent}`
            )
          )
        }

        await tx.inventoryBatch.update({
          where: { sku_batchNumber: { sku: item.sku, batchNumber: item.batchNumber } },
          data: {
            availableBalance: { decrement: item.qtySent },
            totalQtyOut: { increment: item.qtySent }
          }
        })
      }

      // 3. If tied to a Sales Order, mark it as fulfilled
      if (data.soId) {
        await tx.salesOrder.update({
          where: { id: data.soId },
          data: { status: "FULFILLED" }
        }).catch(err => console.warn("Failed to update SalesOrder status to FULFILLED:", err))
      }
    })

    try {
      revalidatePath("/forms/warehouse/distribution")
      revalidatePath("/forms/warehouse/overview")
      revalidatePath("/forms/warehouse/dashboard")
      revalidatePath("/forms/sales-ordering/orders")
    } catch {
      // ignore when run outside Next.js request context
    }
    return { success: true }
  } catch (error: any) {
    console.error("Failed to create DO:", error)
    return { success: false, error: error.message }
  }
}

export async function processGoodsReturn(distributionOrderId: string, sku: string, batchNumber: string, qtyReturned: number, reason: ReturnReason) {
  const { pick } = await getServerI18n()
  try {
    const distOrder = await prisma.distributionOrder.findUnique({
      where: { id: distributionOrderId }
    })

    if (!distOrder) {
      return { success: false, error: pick("Distribution Order not found", "Pesanan Penghantaran (DO) tidak ditemui") }
    }

    await prisma.$transaction(async (tx) => {
      // Create return note (Quarantine logic means we do NOT restock InventoryBatch)
      await tx.goodsReturnNote.create({
        data: {
          distributionOrderId,
          sku,
          batchNumber,
          qtyReturned,
          reason,
          status: "QUARANTINE"
        }
      })
    })

    revalidatePath("/forms/warehouse/quarantine")
    return { success: true }
  } catch (error: any) {
    console.error("Failed to process goods return:", error)
    return { success: false, error: error.message }
  }
}

export async function getPendingTransfers() {
  return prisma.productionTransfer.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: 'asc' }
  })
}

export async function getAvailableInventory() {
  return prisma.inventoryBatch.findMany({
    where: { availableBalance: { gt: 0 } },
    orderBy: { batchNumber: 'asc' }
  })
}

export async function restockQuarantineItem(data: { id: string, signature: string, reason: string, staffName: string }) {
  const { pick } = await getServerI18n()
  try {
    const returnNote = await prisma.goodsReturnNote.findUnique({
      where: { id: data.id }
    })
    
    if (!returnNote) throw new Error(pick("Item not found", "Item tidak ditemui"))
    if (returnNote.status !== "QUARANTINE") throw new Error(pick("Item is not in quarantine", "Item tidak berada dalam kuarantin"))

    await prisma.$transaction(async (tx) => {
      // Update Return Note
      await tx.goodsReturnNote.update({
        where: { id: data.id },
        data: {
          status: "RESTOCKED",
          restockedAt: new Date(),
          restockedBy: data.staffName,
          restockedSignature: data.signature,
          restockedReason: data.reason
        }
      })

      // Add back to inventory (totalQtyIn and availableBalance)
      await tx.inventoryBatch.upsert({
        where: { sku_batchNumber: { sku: returnNote.sku, batchNumber: returnNote.batchNumber } },
        create: {
          batchNumber: returnNote.batchNumber,
          sku: returnNote.sku,
          totalQtyIn: returnNote.qtyReturned,
          availableBalance: returnNote.qtyReturned
        },
        update: {
          totalQtyIn: { increment: returnNote.qtyReturned },
          availableBalance: { increment: returnNote.qtyReturned }
        }
      })
    })

    revalidatePath("/forms/warehouse/quarantine")
    revalidatePath("/forms/warehouse/dashboard")
    return { success: true }
  } catch (error: any) {
    console.error("Failed to restock quarantine item:", error)
    return { success: false, error: error.message }
  }
}

export type LedgerEntry = {
  date: Date
  type: "IN" | "OUT" | "ADJUSTMENT"
  reference: string
  qty: number
  remarks?: string
}

export async function getBatchLedger(sku: string, batchNumber: string) {
  try {
    const entries: LedgerEntry[] = []

    // 1. Warehouse Opening Stock (IN)
    const openingStocks = await prisma.warehouseOpeningStock.findMany({
      where: { sku, batchNumber },
      include: { setBy: true }
    })
    openingStocks.forEach(os => {
      entries.push({
        date: os.createdAt,
        type: "ADJUSTMENT",
        reference: `Opening Stock (M${os.month} Y${os.year})`,
        qty: os.openingQty,
        remarks: `Set by ${os.setBy.name}`
      })
    })

    // 2. Production Transfers (IN)
    const transfers = await prisma.productionTransfer.findMany({
      where: { sku, batchNumber, status: "RECEIVED" }
    })
    transfers.forEach(t => {
      if (t.receivedAt) {
        entries.push({
          date: t.receivedAt,
          type: "IN",
          reference: `Transfer In`,
          qty: t.qtyProduced
        })
      }
    })

    // 3. Handover Items (IN)
    const handovers = await prisma.handoverItem.findMany({
      where: { 
        category: sku, // category typically holds the SKU format in HandoverItem
        batchNo: batchNumber,
        handover: { status: "ACKNOWLEDGED" }
      },
      include: { handover: true }
    })
    handovers.forEach(h => {
      if (h.netToWarehousePcs > 0) {
        entries.push({
          date: h.handover.updatedAt,
          type: "IN",
          reference: `Handover #${h.handover.handoverNumber}`,
          qty: h.netToWarehousePcs
        })
      }
    })

    // 4. Distribution Orders (OUT)
    const dos = await prisma.dOLineItem.findMany({
      where: { sku, batchNumber },
      include: { distributionOrder: true }
    })
    dos.forEach(d => {
      entries.push({
        date: d.distributionOrder.distributionDate,
        type: "OUT",
        reference: `DO #${d.distributionOrder.doNumber}`,
        qty: d.qtySent,
        remarks: `To: ${d.distributionOrder.destination}`
      })
    })

    // 5. Goods Returns (IN)
    const returns = await prisma.goodsReturnNote.findMany({
      where: { sku, batchNumber, status: "RESTOCKED" },
      include: { distributionOrder: true }
    })
    returns.forEach(r => {
      if (r.restockedAt) {
        entries.push({
          date: r.restockedAt,
          type: "IN",
          reference: `Return DO #${r.distributionOrder.doNumber}`,
          qty: r.qtyReturned,
          remarks: `Reason: ${r.reason}`
        })
      }
    })

    // Sort entries by Date ascending
    entries.sort((a, b) => a.date.getTime() - b.date.getTime())

    return { success: true, data: entries }
  } catch (error: any) {
    console.error("Failed to fetch batch ledger:", error)
    return { success: false, error: error.message }
  }
}
