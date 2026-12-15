import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { getBdAccess } from "@/lib/business-development/access"

export const dynamic = "force-dynamic"

export default async function BusinessDevelopmentLayout({ children }: { children: ReactNode }) {
  const access = await getBdAccess()
  if (!access) redirect("/dashboard")
  return <>{children}</>
}
