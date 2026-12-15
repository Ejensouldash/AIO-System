export const dynamic = "force-dynamic"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { SettingsLayoutClient } from "./SettingsLayoutClient"
import { getServerI18n } from "@/lib/i18n/server"

export default async function SettingsPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const { t } = await getServerI18n()
  const isSuperAdmin = session.user.role === "SUPERADMIN"

  // Fetch current user details
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { unit: true } })
  if (!user) redirect("/login")

  const isTrueSuperAdmin = user.role === "SUPERADMIN"

  // Fetch global settings (SuperAdmin only to prevent leaking sensitive keys to non-admin client props)
  let settingsMap: Record<string, string> = {}
  if (isSuperAdmin) {
    const settingsList = await prisma.setting.findMany()
    settingsList.forEach(s => { settingsMap[s.key] = s.value })
    // Secrets are write-only: only tell the client whether one is set.
    settingsMap["RESEND_API_KEY_SET"] = settingsMap["RESEND_API_KEY"] || process.env.RESEND_API_KEY ? "1" : ""
    delete settingsMap["RESEND_API_KEY"]
    delete settingsMap["SMTP_PASSWORD"]
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-gray-900">{t("auth.userSettingsTitle")}</h1>
        <p className="text-sm text-gray-500 mt-1 font-medium">{t("auth.userSettingsSubtitle")}</p>
      </div>

      <SettingsLayoutClient
        user={user}
        settingsMap={settingsMap}
        isSuperAdmin={isSuperAdmin}
        isTrueSuperAdmin={isTrueSuperAdmin}
      />
    </div>
  )
}
