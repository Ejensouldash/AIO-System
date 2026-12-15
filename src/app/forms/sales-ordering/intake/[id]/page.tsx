export const dynamic = "force-dynamic"

import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft, FileText, FileWarning } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { normalizeExtractedDocument, type SalesValidationIssue } from "@/lib/sales-ordering/types"
import { IntakeReview } from "@/components/sales-ordering/IntakeReview"
import { RetryIntakeButton } from "@/components/sales-ordering/RetryIntakeButton"
import { canAccessSalesOrderingTab, canManageSalesOrderingDocuments, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"

export default async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessSalesOrderingTab(access, "intake")) redirect(firstSalesOrderingPath(access))
  const { pick, tStatus } = await getServerI18n()
  const { id } = await params
  const intake = await prisma.salesDocumentIntake.findUnique({
    where: { id },
    include: {
      matchedCustomer: { select: { id: true, customerCode: true, sageCustomerId: true, legalName: true, tradingName: true, creditTermsRaw: true, zone: true } },
      salesOrder: { select: { id: true, internalSoNo: true } },
      creditCheckCase: { select: { id: true, caseNo: true } },
    },
  })
  if (!intake) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={intake.documentType === "E_INVOICE_CORPORATE" ? "/forms/sales-ordering/documents" : "/forms/sales-ordering/intake"}
            className="inline-flex items-center gap-1 text-xs font-black text-cyan-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {intake.documentType === "E_INVOICE_CORPORATE" ? pick("Documents", "Dokumen") : pick("Intake queue", "Giliran kemasukan")}
          </Link>
          {intake.logNo && (
            <p className="mt-2 inline-flex rounded-full border border-cyan-200 bg-cyan-50 px-3 py-0.5 font-mono text-xs font-black tracking-wide text-cyan-800">
              {pick("LOG No.", "No. LOG")} {intake.logNo}
            </p>
          )}
          {intake.source === "BD" && (
            <p className="mt-2 ml-2 inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-0.5 text-xs font-black text-teal-800">
              {pick("Submitted by BD", "Dihantar oleh BD")}
            </p>
          )}
          {intake.submissionNote && (
            <p className="mt-2 max-w-2xl rounded-lg border border-teal-100 bg-teal-50/60 px-3 py-2 text-sm text-teal-900">
              <b>{pick("BD note:", "Nota BD:")}</b> {intake.submissionNote}
            </p>
          )}
          <h2 className="mt-2 text-2xl font-black text-slate-950">{intake.fileName}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {pick("Status:", "Status:")} {tStatus(intake.status)} · {pick("R2 private object", "Objek peribadi R2")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {intake.documentType === "E_INVOICE_CORPORATE" && (
            <a
              href={`/api/sales-ordering/pdf/e-invoice/${id}?refresh=true`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-black text-white hover:bg-purple-700 transition shadow-sm"
            >
              <FileText className="h-4 w-4" />
              {pick("View E-Invoice PDF", "Lihat PDF E-Invoice")}
            </a>
          )}
          {intake.creditCheckCase && (
            <Link href={`/forms/sales-ordering/credit-check/${intake.creditCheckCase.id}`} className="rounded-xl border border-cyan-200 bg-white px-4 py-3 text-sm font-black text-cyan-700 hover:bg-cyan-50">
              {pick("Open", "Buka")} {intake.creditCheckCase.caseNo || pick("PO-SOA Check", "Semakan PO-SOA")}
            </Link>
          )}
          {intake.salesOrder && (
            <Link href={`/forms/sales-ordering/orders/${intake.salesOrder.id}`} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white">
              {pick("Open", "Buka")} {intake.salesOrder.internalSoNo}
            </Link>
          )}
        </div>
      </div>
      {intake.salesOrder ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <p className="font-black text-emerald-900">{pick(`Sales Order ${intake.salesOrder.internalSoNo} has been created.`, `Pesanan Jualan ${intake.salesOrder.internalSoNo} telah dicipta.`)}</p>
          <p className="mt-1 text-sm text-emerald-700">{pick("This intake document is locked as an audit source.", "Dokumen kemasukan ini dikunci sebagai sumber audit.")}</p>
        </div>
      ) : intake.extractedData ? (
        <IntakeReview
          intakeId={id}
          initialDocument={normalizeExtractedDocument(intake.extractedData)}
          initialCustomer={intake.matchedCustomer}
          issues={(Array.isArray(intake.validationIssues) ? intake.validationIssues : []) as SalesValidationIssue[]}
          canManageDocuments={canManageSalesOrderingDocuments(access)}
        />
      ) : (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <FileWarning className="h-8 w-8 text-rose-600" />
          <h3 className="mt-3 font-black text-rose-900">{pick("AI extraction was unsuccessful", "Pengekstrakan AI tidak berjaya")}</h3>
          <p className="mt-1 mb-4 text-sm text-rose-700">{intake.errorMessage || pick("PDF has not been processed.", "PDF belum diproses.")}</p>
          {canManageSalesOrderingDocuments(access) ? (
            <RetryIntakeButton intakeId={id} />
          ) : (
            <p className="text-sm font-bold text-rose-800">
              {pick("Edit / Delete Documents permission is required to reprocess with AI.", "Kebenaran Sunting / Padam Dokumen diperlukan untuk memproses semula dengan AI.")}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
