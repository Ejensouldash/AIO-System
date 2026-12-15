export const BD_DOCUMENT_CATEGORIES = [
  "REGISTRATION",
  "PERSONAL_DATA_SSM",
  "BANK_HEADER",
  "PAYMENT_TERMS",
  "PURCHASE_ORDER",
  "QUOTATION",
  "TTA",
  "OTHER",
] as const

export type BdDocumentCategory = (typeof BD_DOCUMENT_CATEGORIES)[number]

export function bdDocumentCategoryLabel(c: string, pick: (en: string, bm: string) => string) {
  switch (c) {
    case "REGISTRATION": return pick("Customer Registration", "Pendaftaran Pelanggan")
    case "PERSONAL_DATA_SSM": return pick("SSM / Personal Data", "SSM / Data Peribadi")
    case "BANK_HEADER": return pick("Bank Header", "Pengepala Bank")
    case "PAYMENT_TERMS": return pick("Payment Terms", "Terma Bayaran")
    case "PURCHASE_ORDER": return pick("Purchase Order", "Pesanan Pembelian")
    case "QUOTATION": return pick("Quotation", "Sebut Harga")
    case "TTA": return pick("Trade Terms Agreement (TTA)", "Perjanjian Terma Dagangan (TTA)")
    default: return pick("Other", "Lain-lain")
  }
}

export const BD_DOCUMENT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

export const BD_DOCUMENT_MAX_SIZE = 20 * 1024 * 1024
