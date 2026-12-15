import "server-only"

import { createHash } from "crypto"
import { prisma } from "@/lib/prisma"
import { putR2Object, safePdfName } from "@/lib/sales-ordering/r2"
import { nextSequence } from "@/lib/sequence"

export const MAX_INTAKE_PDF_SIZE = 20 * 1024 * 1024

export type IntakeUploadResult =
  | { ok: true; intakeId: string; objectKey: string; logNo: string }
  | { ok: false; status: number; error: string; duplicateId?: string; duplicateLogNo?: string | null }

/**
 * Stores a customer PO PDF in R2 and records it as a PO Upload intake with its LOG running number.
 * Shared by SOD "PO Upload" and BD "Submit PO" so both land in the same pipeline.
 */
export async function createIntakeFromPdf(opts: {
  file: File
  uploadedById: string
  source?: "SOD" | "BD"
  submissionNote?: string | null
}): Promise<IntakeUploadResult> {
  const { file } = opts
  const fileName = file.name.trim()
  const fileSize = file.size

  if (!fileName.toLowerCase().endsWith(".pdf")) return { ok: false, status: 400, error: "Only PDF files are allowed." }
  if (!fileSize || fileSize > MAX_INTAKE_PDF_SIZE) {
    return { ok: false, status: 400, error: "PDF size must be between 1 byte and 20 MB." }
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const fileHash = createHash("sha256").update(buffer).digest("hex")

  // Block re-uploading the exact same PDF so one PO never gets two LOG numbers.
  const duplicate = await prisma.salesDocumentIntake.findFirst({
    where: { fileHash },
    select: { id: true, logNo: true, fileName: true },
  })
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: `This PDF was already uploaded as ${duplicate.logNo || duplicate.fileName}. Open the existing record instead of uploading again.`,
      duplicateId: duplicate.id,
      duplicateLogNo: duplicate.logNo,
    }
  }

  const intakeId = crypto.randomUUID()
  const now = new Date()
  const objectKey = `sales-order-intake/pending/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${intakeId}-${safePdfName(fileName)}`

  // Upload directly from server to Cloudflare R2 (bypasses browser CORS completely)
  await putR2Object(objectKey, buffer, "application/pdf")

  const logNo = await prisma.$transaction(async tx => {
    const reserved = await nextSequence("POL", tx)
    await tx.salesDocumentIntake.create({
      data: {
        id: intakeId,
        logNo: reserved,
        fileHash,
        fileName,
        fileSize,
        mimeType: file.type || "application/pdf",
        r2ObjectKey: objectKey,
        uploadedById: opts.uploadedById,
        source: opts.source || "SOD",
        submissionNote: opts.submissionNote?.trim() || null,
      },
    })
    return reserved
  })

  return { ok: true, intakeId, objectKey, logNo }
}
