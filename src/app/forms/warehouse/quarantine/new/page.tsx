export const dynamic = "force-dynamic"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { ReturnForm } from "./ReturnForm"
import { getServerI18n } from "@/lib/i18n/server"

export default async function NewReturnPage({
  searchParams
}: {
  searchParams: Promise<{ doId?: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")
  const { pick } = await getServerI18n()

  const { doId } = await searchParams
  let doOrder = null
  if (doId) {
    doOrder = await prisma.distributionOrder.findUnique({
      where: { id: doId },
      include: { items: true }
    })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-2xl font-black uppercase tracking-tighter">{pick("Log Returned / Damaged Goods", "Rekod Barangan Dipulangkan / Rosak")}</h2>

      {!doOrder ? (
        <div className="bg-red-50 text-red-600 p-4 font-bold border-2 border-red-200">
          {pick("Valid DO ID is required. Please select a DO from the Distribution list.", "ID DO yang sah diperlukan. Sila pilih DO daripada senarai Pengedaran.")}
        </div>
      ) : (
        <ReturnForm doOrder={doOrder} userId={session.user.id} />
      )}
    </div>
  )
}
