import type { Locale } from "./config"

const STATUS_LABELS: Record<string, { en: string; ms: string }> = {
  // Roles
  SUPERADMIN: { en: "Super Admin", ms: "Pentadbir Utama" },
  SUPERVISOR: { en: "Supervisor", ms: "Penyelia" },
  STAFF: { en: "Staff", ms: "Staf" },

  // Common & Transfers
  PENDING: { en: "Pending", ms: "Menunggu" },
  RECEIVED: { en: "Received", ms: "Diterima" },
  APPROVED: { en: "Approved", ms: "Diluluskan" },
  REJECTED: { en: "Rejected", ms: "Ditolak" },
  CANCELLED: { en: "Cancelled", ms: "Dibatalkan" },
  COMPLETED: { en: "Completed", ms: "Selesai" },
  DRAFT: { en: "Draft", ms: "Draf" },
  SUBMITTED: { en: "Submitted", ms: "Dihantar" },
  POSTED: { en: "Posted", ms: "Direkodkan" },
  REVERSED: { en: "Reversed", ms: "Dibatalkan Semula" },
  ACTIVE: { en: "Active", ms: "Aktif" },
  INACTIVE: { en: "Inactive", ms: "Tidak Aktif" },
  VERIFIED: { en: "Verified", ms: "Disahkan" },
  OPEN: { en: "Open", ms: "Terbuka" },
  CLOSED: { en: "Closed", ms: "Ditutup" },
  IN_PROGRESS: { en: "In Progress", ms: "Dalam Proses" },
  ON_HOLD: { en: "On Hold", ms: "Ditangguhkan" },
  HOLD: { en: "Hold", ms: "Tahan" },
  RELEASED: { en: "Released", ms: "Dilepaskan" },
  EXPIRED: { en: "Expired", ms: "Tamat Tempoh" },
  FAILED: { en: "Failed", ms: "Gagal" },
  SENT: { en: "Sent", ms: "Dihantar" },
  QUEUED: { en: "Queued", ms: "Dalam Giliran" },

  // Distribution Order (DO)
  PREPARING: { en: "Preparing", ms: "Sedang Disediakan" },
  SHIPPED: { en: "Shipped", ms: "Dihantar Keluar" },
  DELIVERED: { en: "Delivered", ms: "Telah Dihantar" },
  RETURNED: { en: "Returned", ms: "Dipulangkan" },
  DISPATCHED: { en: "Dispatched", ms: "Dihantar" },
  IN_TRANSIT: { en: "In Transit", ms: "Dalam Perjalanan" },

  // Gatepass
  AWAITING_CUSTOMER: { en: "Awaiting Customer", ms: "Menunggu Pelanggan" },
  CUSTOMER_SUBMITTED: { en: "Customer Submitted", ms: "Dihantar Pelanggan" },
  WAREHOUSE_ACKNOWLEDGED: { en: "Warehouse Acknowledged", ms: "Disahkan Gudang" },
  READY_FOR_PICKUP: { en: "Ready for Pickup", ms: "Sedia Diambil" },
  CHECKED_IN: { en: "Checked In", ms: "Daftar Masuk" },
  LOADING: { en: "Loading", ms: "Sedang Dimuat" },
  CHECKED_OUT: { en: "Checked Out", ms: "Daftar Keluar" },
  NO_SHOW: { en: "No Show", ms: "Tidak Hadir" },

  // Returns & Quarantine
  QUARANTINE: { en: "Quarantine", ms: "Kuarantin" },
  SCRAP: { en: "Scrap", ms: "Skrap" },
  REPACKED: { en: "Repacked", ms: "Dibungkus Semula" },
  RESTOCKED: { en: "Restocked", ms: "Dimasukkan Semula" },
  DAMAGE: { en: "Damage", ms: "Rosak" },
  WRONG_PO: { en: "Wrong PO", ms: "PO Salah" },
  DELIVERY_FAIL: { en: "Delivery Fail", ms: "Penghantaran Gagal" },

  // Pallet
  USABLE: { en: "Usable", ms: "Boleh Diguna" },
  DAMAGED: { en: "Damaged", ms: "Rosak" },
  LOST: { en: "Lost", ms: "Hilang" },
  IN_WAREHOUSE: { en: "In Warehouse", ms: "Di Gudang" },
  WITH_CUSTOMER: { en: "With Customer", ms: "Dengan Pelanggan" },
  OPENING_BALANCE: { en: "Opening Balance", ms: "Baki Permulaan" },
  ISSUE_OUT: { en: "Issue Out", ms: "Keluar" },
  RETURN_IN: { en: "Return In", ms: "Pulangan Masuk" },
  TRANSFER: { en: "Transfer", ms: "Pindahan" },
  DAMAGE_RETURN: { en: "Damage Return", ms: "Pulangan Rosak" },
  LOST_WRITE_OFF: { en: "Lost Write-Off", ms: "Hapus Kira Hilang" },
  ADJUSTMENT_IN: { en: "Adjustment In", ms: "Pelarasan Masuk" },
  ADJUSTMENT_OUT: { en: "Adjustment Out", ms: "Pelarasan Keluar" },
  REVERSAL: { en: "Reversal", ms: "Pembalikan" },

  // Sales Ordering
  AWAITING_INVOICE: { en: "Awaiting Invoice", ms: "Menunggu Invois" },
  AWAITING_PAYMENT: { en: "Awaiting Payment", ms: "Menunggu Bayaran" },
  SUBMITTED_TO_WAREHOUSE: { en: "Released to Warehouse", ms: "Dilepaskan ke Gudang" },
  FULFILLED: { en: "Fulfilled", ms: "Dipenuhi" },
  UNPAID: { en: "Unpaid", ms: "Belum Dibayar" },
  PARTIAL: { en: "Partially Paid", ms: "Dibayar Separa" },
  PAID: { en: "Paid", ms: "Dibayar" },
  SO_CREATED: { en: "SO Created", ms: "SO Dicipta" },
  APPROVED_INTAKE: { en: "Sent to PO-SOA Check", ms: "Dihantar ke Semakan PO-SOA" },
  PENDING_SOA: { en: "Pending SOA", ms: "Menunggu SOA" },
  READY_FOR_SO: { en: "Ready for SO", ms: "Sedia untuk SO" },
  UPLOADED: { en: "Uploaded", ms: "Dimuat Naik" },
  PROCESSING: { en: "Processing", ms: "Sedang Diproses" },
  PROCESSED: { en: "Processed", ms: "Telah Diproses" },
  NEEDS_REVIEW: { en: "Needs Review", ms: "Perlu Semakan" },
  CONVERTED: { en: "Converted", ms: "Ditukar ke SO" },
  CONFIRMED: { en: "Confirmed", ms: "Disahkan" },
  PROCEED: { en: "Proceed", ms: "Teruskan" },
  BLOCK: { en: "Block", ms: "Sekat" },
  PASS: { en: "Pass", ms: "Lulus" },
  FAIL: { en: "Fail", ms: "Gagal" },
  WARNING: { en: "Warning", ms: "Amaran" },

  // Maintenance / FMS
  NEW: { en: "New", ms: "Baru" },
  ASSIGNED: { en: "Assigned", ms: "Ditugaskan" },
  ACKNOWLEDGED: { en: "Acknowledged", ms: "Diakui" },
  PENDING_VERIFICATION: { en: "Pending Verification", ms: "Menunggu Pengesahan" },
  PENDING_PARTS: { en: "Pending Parts", ms: "Menunggu Alat Ganti" },
  RESOLVED: { en: "Resolved", ms: "Selesai" },
  LOW: { en: "Low", ms: "Rendah" },
  MEDIUM: { en: "Medium", ms: "Sederhana" },
  HIGH: { en: "High", ms: "Tinggi" },
  CRITICAL: { en: "Critical", ms: "Kritikal" },
  URGENT: { en: "Urgent", ms: "Segera" },
  NORMAL: { en: "Normal", ms: "Normal" },
  PREVENTIVE: { en: "Preventive", ms: "Pencegahan" },
  CORRECTIVE: { en: "Corrective", ms: "Pembaikan" },
  BREAKDOWN: { en: "Breakdown", ms: "Kerosakan" },
  INSPECTION: { en: "Inspection", ms: "Pemeriksaan" },

  // Assets
  AVAILABLE: { en: "Available", ms: "Tersedia" },
  IN_USE: { en: "In Use", ms: "Sedang Digunakan" },
  UNDER_MAINTENANCE: { en: "Under Maintenance", ms: "Dalam Penyelenggaraan" },
  MAINTENANCE: { en: "Maintenance", ms: "Penyelenggaraan" },
  RETIRED: { en: "Retired", ms: "Dilupuskan" },
  DISPOSED: { en: "Disposed", ms: "Dilupuskan" },
  MISSING: { en: "Missing", ms: "Hilang" },
  GOOD: { en: "Good", ms: "Baik" },
  FAIR: { en: "Fair", ms: "Sederhana" },
  POOR: { en: "Poor", ms: "Kurang Baik" },
}

export function translateStatus(status: string | null | undefined, locale: Locale): string {
  if (!status) return "-"
  const key = status.trim().toUpperCase().replace(/[\s-]+/g, "_")
  const entry = STATUS_LABELS[key]
  if (entry) return entry[locale]
  return status.replace(/_/g, " ")
}
