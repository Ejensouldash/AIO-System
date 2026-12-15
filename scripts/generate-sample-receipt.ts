/**
 * Generates public/sample-documents/06_RESIT_BAYARAN_DUITNOW.pdf: a sample DuitNow payment
 * receipt for SO testing (matches Scenario 1, RM 21,250.00). Run: npx tsx scripts/generate-sample-receipt.ts
 */
import { jsPDF } from "jspdf"
import fs from "node:fs"
import path from "node:path"

const doc = new jsPDF({ unit: "mm", format: "a5" })
const W = doc.internal.pageSize.getWidth()

doc.setFillColor(214, 0, 110)
doc.rect(0, 0, W, 26, "F")
doc.setTextColor(255, 255, 255)
doc.setFont("helvetica", "bold")
doc.setFontSize(15)
doc.text("SAMPLE BANK BERHAD", 10, 12)
doc.setFontSize(9)
doc.setFont("helvetica", "normal")
doc.text("DuitNow Transfer - Transaction Receipt", 10, 19)

doc.setTextColor(20, 20, 20)
doc.setFont("helvetica", "bold")
doc.setFontSize(12)
doc.text("Transfer Successful", W / 2, 38, { align: "center" })
doc.setFontSize(20)
doc.text("RM 21,250.00", W / 2, 49, { align: "center" })

const rows: [string, string][] = [
  ["Reference No.", "DN20261125MYB8842017"],
  ["Transaction Date", "25/11/2026 10:42:17"],
  ["Payment Method", "DuitNow Transfer"],
  ["From Account", "TEST CUSTOMER LWI (TEST PROFILE)"],
  ["From Bank", "Sample Bank Berhad  xxxx-xxxx-4417"],
  ["To Account", "LANGKAWI WATER INDUSTRY SDN. BHD."],
  ["To Bank", "Sample Bank Berhad  xxxx-xxxx-9021"],
  ["Recipient Reference", "PO-LWI-2026-001"],
  ["Payment Details", "Payment for PO-LWI-2026-001"],
  ["Status", "Successful"],
]
let y = 62
doc.setFontSize(9)
for (const [k, v] of rows) {
  doc.setFont("helvetica", "normal")
  doc.setTextColor(110, 110, 110)
  doc.text(k, 10, y)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(20, 20, 20)
  doc.text(v, W - 10, y, { align: "right" })
  doc.setDrawColor(230, 230, 230)
  doc.line(10, y + 2.5, W - 10, y + 2.5)
  y += 9
}
doc.setFont("helvetica", "italic")
doc.setFontSize(7)
doc.setTextColor(140, 140, 140)
doc.text("SAMPLE DOCUMENT FOR SYSTEM TESTING ONLY - NOT A REAL BANK RECEIPT", W / 2, y + 8, { align: "center" })

const out = path.join(process.cwd(), "public", "sample-documents", "06_RESIT_BAYARAN_DUITNOW.pdf")
fs.writeFileSync(out, Buffer.from(doc.output("arraybuffer")))
console.log("Wrote", out)
