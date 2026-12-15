export const dynamic = "force-dynamic"

import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { CreditCheckReview } from "@/components/sales-ordering/CreditCheckReview"
import { canAccessSalesOrderingTab, canManageSalesOrderingDocuments, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import type { CreditResult } from "@/lib/sales-ordering/credit-check"
import type { ExtractedSalesDocument } from "@/lib/sales-ordering/types"
import { getServerI18n } from "@/lib/i18n/server"
import { CreditCaseSalesOrderPanel } from "@/components/sales-ordering/CreditCaseSalesOrderPanel"
import { isCreditCaseApproved } from "@/lib/sales-ordering/so-service"

export default async function CreditCheckDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessSalesOrderingTab(access, "creditCheck")) redirect(firstSalesOrderingPath(access))
  const { pick } = await getServerI18n()

  const { id } = await params
  const item = await prisma.creditCheckCase.findUnique({
    where: { id },
    include: {
      intake: { select: { id: true, logNo: true } },
      salesOrder: { select: { id: true, internalSoNo: true, status: true } },
    },
  })
  if (!item) notFound()

  if (!item.result || !item.poData) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <Link href="/forms/sales-ordering/credit-check" className="text-sm font-black text-cyan-700">
          ← {pick("Back to PO-SOA Check", "Kembali ke Semakan PO-SOA")}
        </Link>
        <p className="mt-3 font-black text-rose-900">{pick("Evaluation incomplete.", "Penilaian tidak lengkap.")}</p>
        <p className="mt-1 text-sm text-rose-700">{item.errorMessage || pick("Please reprocess both documents.", "Sila proses semula kedua-dua dokumen.")}</p>
      </div>
    )
  }

  const po = item.poData as unknown as ExtractedSalesDocument

  return (
    <div className="space-y-6">
      <Link href="/forms/sales-ordering/credit-check" className="inline-flex items-center gap-1 text-xs font-black text-cyan-700 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> {pick("Back to PO-SOA Check List", "Kembali ke Senarai Semakan PO-SOA")}
      </Link>
      <CreditCaseSalesOrderPanel
        caseId={item.id}
        caseNo={item.caseNo}
        logNo={item.intake?.logNo || null}
        intakeId={item.intake?.id || null}
        approved={isCreditCaseApproved(item)}
        canCreate={canManageSalesOrderingDocuments(access)}
        salesOrder={item.salesOrder}
      />
      <CreditCheckReview
        id={item.id}
        result={item.result as unknown as CreditResult}
        poDate={po.documentDate}
        poNumber={po.poNumber}
        poTotal={po.totals.grandTotal}
        canDecide={canManageSalesOrderingDocuments(access)}
        finalDecision={item.finalDecision}
        status={item.status}
        financeRemarks={item.financeRemarks || item.justification}
        financeEvidenceUrl={item.financeEvidenceUrl}
        financeEvidenceName={item.financeEvidenceName}
      />
    </div>
  )
}
