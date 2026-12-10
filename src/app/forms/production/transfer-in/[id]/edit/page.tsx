export const dynamic = "force-dynamic"

import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { TransferInForm } from "@/components/forms/TransferInForm"
import { getTransferInById } from "@/app/actions/transferIn"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { systemDoSource } from "@/lib/warehouse/systemDo"
import { getServerI18n } from "@/lib/i18n/server"

export const metadata = {
  title: "Edit Delivery Order (Transfer In)",
}

export default async function EditTransferInPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const resolvedParams = await params
  const { pick } = await getServerI18n()
  const { id } = resolvedParams
  
  const result = await getTransferInById(id)
  
  if (!result.success || !result.data) {
    return (
      <div className="min-h-screen bg-gray-100 p-8 flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-red-600 mb-4">{pick("Transfer In Not Found", "Pindahan Masuk Tidak Ditemui")}</h1>
        <Link href="/forms/production/transfer-in/history" className="text-emerald-600 hover:underline">
          {pick("Return to History", "Kembali ke Sejarah")}
        </Link>
      </div>
    )
  }

  const transfer = result.data

  // A system-generated DO only mirrors its source record. Editing it here would desynchronise the
  // two — see src/lib/warehouse/systemDo.ts for the incident this guard exists to prevent.
  const doSource = systemDoSource(transfer.doNumber)
  if (doSource) {
    const origin =
      doSource === "DRM"
        ? { label: pick("Daily Raw Material (Warehouse) Form", "Borang Bahan Mentah Harian (Gudang)"), href: "/forms/warehouse/reports/raw-material" }
        : { label: pick("Material Withdrawal Record", "Rekod Pengeluaran Bahan"), href: "/forms/warehouse/reports/raw-material/withdraw" }

    return (
      <div className="min-h-screen bg-gray-100 p-8 flex flex-col items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-sm text-center max-w-lg border-l-4 border-amber-500">
          <h1 className="text-xl font-bold text-gray-900 mb-2">{pick("System-Generated DO", "DO Dijana Sistem")}</h1>
          <p className="text-gray-600 mb-2">
            <span className="font-bold">{transfer.doNumber}</span> {pick("is automatically generated from", "dijana secara automatik daripada")}{" "}
            {origin.label} {pick("and cannot be modified here.", "dan tidak boleh diubah di sini.")}
          </p>
          <p className="text-sm text-gray-500 mb-6">
            {pick("If the quantity or date is incorrect, update the source record — this DO will synchronize", "Jika kuantiti atau tarikh tidak tepat, kemas kini rekod asal — DO ini akan diselaras")}
            {pick("automatically. Editing it here creates inventory balance mismatches between warehouse and production.", "secara automatik. Menyuntingnya di sini akan menyebabkan ketidakpadanan baki inventori antara gudang dan pengeluaran.")}
          </p>
          <div className="flex gap-4 justify-center">
            <Link href={origin.href} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-emerald-700 transition-colors">
              {pick("Open Original Record", "Buka Rekod Asal")}
            </Link>
            <Link href={`/forms/production/transfer-in/${id}`} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors">
              {pick("View Only", "Lihat Sahaja")}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Read modules live from the DB — the session JWT goes stale the moment an
  // admin grants a module, which silently locked users out of editing.
  const access = await getAccessInfo()
  const hasAccess = !!access && hasAnyModule(access, ["TRANSFER_IN_HISTORY"])

  // Check if it's within 30 minutes
  const thirtyMinutes = 30 * 60 * 1000
  const isExpired = Date.now() - new Date(transfer.createdAt).getTime() > thirtyMinutes

  if (isExpired && !hasAccess) {
    return (
      <div className="min-h-screen bg-gray-100 p-8 flex flex-col items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-sm text-center max-w-md border-l-4 border-amber-500">
          <h1 className="text-xl font-bold text-gray-900 mb-2">{pick("Edit Time Expired", "Tempoh Suntingan Tamat")}</h1>
          <p className="text-gray-600 mb-6">
            {pick("You can only edit a Transfer In record within 30 minutes of submission. This record can no longer be edited.", "Anda hanya boleh menyunting rekod Pindahan Masuk dalam tempoh 30 minit selepas penghantaran. Rekod ini tidak lagi boleh disunting.")}
          </p>
          <div className="flex gap-4 justify-center">
            <Link href={`/forms/production/transfer-in/${id}`} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-emerald-700 transition-colors">
              {pick("View Only", "Lihat Sahaja")}
            </Link>
            <Link href="/forms/production/transfer-in/history" className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors">
              {pick("Back to History", "Kembali ke Sejarah")}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex justify-between items-center bg-amber-50 p-4 rounded-xl border border-amber-200">
          <div>
            <h1 className="font-bold text-amber-900">{pick("Editing Mode Active", "Mod Suntingan Aktif")}</h1>
            <p className="text-sm text-amber-700">{pick("You are editing an existing record. Changes will overwrite the previous data.", "Anda sedang menyunting rekod sedia ada. Perubahan akan menggantikan data sebelumnya.")}</p>
          </div>
          <Link href="/forms/production/transfer-in/history" className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm inline-flex items-center">
            {pick("Cancel", "Batal")}
          </Link>
        </div>
        <TransferInForm userName={session.user?.name || "Unknown"} initialData={transfer} />
      </div>
    </div>
  )
}
