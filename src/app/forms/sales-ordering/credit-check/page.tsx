export const dynamic = "force-dynamic"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CreditCheckUploader } from "@/components/sales-ordering/CreditCheckUploader"
import { CreditCheckCasesList } from "@/components/sales-ordering/CreditCheckCasesList"
import { canAccessSalesOrderingTab, firstSalesOrderingPath, getSalesOrderingAccess } from "@/lib/sales-ordering/access"
import { getServerI18n } from "@/lib/i18n/server"

export default async function CreditCheckPage({ searchParams }: { searchParams: Promise<{ highlight?: string }> }) {
  const access = await getSalesOrderingAccess()
  if (!access) redirect("/dashboard")
  if (!canAccessSalesOrderingTab(access, "creditCheck")) redirect(firstSalesOrderingPath(access))
  const { pick } = await getServerI18n()

  const highlight = (await searchParams).highlight
  let existingCase = null
  if (highlight) {
    const record = await prisma.creditCheckCase.findUnique({ where: { id: highlight } })
    if (record) {
      existingCase = { id: record.id, poFileName: record.poFileName }
    }
  }

  // Fetch recent CreditCheckCase records
  const recentCases = await prisma.creditCheckCase.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      poFileName: true,
      soaFileName: true,
      status: true,
      recommendation: true,
      finalDecision: true,
      financeRemarks: true,
      createdAt: true,
      poData: true,
      caseNo: true,
      intake: { select: { logNo: true } },
      salesOrder: { select: { id: true, internalSoNo: true } },
    }
  })

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-700">{pick("Finance & Credit Control", "Kewangan & Kawalan Kredit")}</p>
        <h2 className="mt-2 text-3xl font-black text-slate-950">{pick("PO-SOA Credit Check & Finance Workflow", "Semakan Kredit PO-SOA & Aliran Kerja Kewangan")}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {pick(
            "AI parses both PO and SOA PDFs. The system computes invoice status against the SOA statement date. SOD reviews SOA → ON_HOLD (Finance Review) → PROCEED / REJECT (BD Follow-up).",
            "AI menghuraikan kedua-dua PDF PO dan SOA. Sistem mengira status invois berbanding tarikh penyata SOA. SOD menyemak SOA → DITANGGUHKAN (Semakan Kewangan) → TERUSKAN / TOLAK (Tindakan Susulan BD)."
          )}
        </p>
      </section>

      <CreditCheckUploader existingCase={existingCase} />

      <CreditCheckCasesList items={recentCases} />
    </div>
  )
}
