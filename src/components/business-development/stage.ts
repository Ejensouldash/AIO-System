import type { BdStage } from "@/lib/business-development/order-chain"

type Pick = (en: string, bm: string) => string

export function bdStageLabel(stage: BdStage, pick: Pick) {
  switch (stage) {
    case "SUBMITTED": return pick("Submitted (LOG)", "Dihantar (LOG)")
    case "PO_SOA_CHECK": return pick("PO-SOA Check", "Semakan PO-SOA")
    case "ON_HOLD": return pick("On Hold", "Ditahan")
    case "REJECTED": return pick("Rejected", "Ditolak")
    case "AWAITING_INVOICE": return pick("Awaiting Invoice", "Menunggu Invois")
    case "AWAITING_PAYMENT": return pick("Awaiting Payment", "Menunggu Bayaran")
    case "AT_WAREHOUSE": return pick("At Warehouse", "Di Gudang")
    case "DISPATCHED": return pick("Dispatched (DO)", "Dihantar (DO)")
    case "DELIVERED": return pick("Delivered", "Diterima")
  }
}

export function bdStageClass(stage: BdStage) {
  switch (stage) {
    case "SUBMITTED": return "bg-slate-100 text-slate-700 border-slate-200"
    case "PO_SOA_CHECK": return "bg-violet-50 text-violet-700 border-violet-200"
    case "ON_HOLD": return "bg-orange-50 text-orange-700 border-orange-200"
    case "REJECTED": return "bg-red-50 text-red-700 border-red-200"
    case "AWAITING_INVOICE": return "bg-amber-50 text-amber-800 border-amber-200"
    case "AWAITING_PAYMENT": return "bg-amber-50 text-amber-800 border-amber-200"
    case "AT_WAREHOUSE": return "bg-cyan-50 text-cyan-800 border-cyan-200"
    case "DISPATCHED": return "bg-blue-50 text-blue-700 border-blue-200"
    case "DELIVERED": return "bg-emerald-50 text-emerald-700 border-emerald-200"
  }
}

/** Index of the furthest completed step, for the 6-step chain tracker. */
export function bdStageStep(stage: BdStage) {
  switch (stage) {
    case "SUBMITTED": return 0
    case "PO_SOA_CHECK":
    case "ON_HOLD":
    case "REJECTED": return 1
    case "AWAITING_INVOICE": return 2
    case "AWAITING_PAYMENT": return 3
    case "AT_WAREHOUSE": return 4
    case "DISPATCHED":
    case "DELIVERED": return 5
  }
}

export function expediteStatusLabel(status: string, pick: Pick) {
  switch (status) {
    case "PENDING": return pick("Pending SOD", "Menunggu SOD")
    case "APPROVED": return pick("Approved — expedited", "Diluluskan — dipercepat")
    case "QC_HOLD": return pick("QC Hold", "Tahanan QC")
    case "PAYMENT_HOLD": return pick("Payment Hold", "Tahanan Bayaran")
    case "CANCELLED": return pick("Cancelled", "Dibatalkan")
    default: return status
  }
}
