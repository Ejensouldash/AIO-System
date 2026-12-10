"use server"

import { signIn, signOut } from "@/auth"
import { AuthError } from "next-auth"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getServerI18n } from "@/lib/i18n/server"
import { LOCALE_COOKIE_NAME, isValidLocale } from "@/lib/i18n/config"

function isSafeCallbackUrl(url: string | null): url is string {
  return !!url && url.startsWith("/") && !url.startsWith("//")
}

export async function loginWithCredentials(formData: FormData) {
  const email = (formData.get("email") as string || "").trim()
  const password = formData.get("password") as string
  const callbackUrl = formData.get("callbackUrl") as string | null
  const targetUrl = isSafeCallbackUrl(callbackUrl) ? callbackUrl : "/dashboard"
  const { t } = await getServerI18n()

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    })
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { success: false, error: t("auth.invalidCredentials") }
        default:
          return { success: false, error: t("auth.authServerError") }
      }
    }
    throw error
  }

  // Sync user's persisted preferredLocale into cookie so shared devices restore their choice
  try {
    const dbUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { preferredLocale: true },
    })
    if (dbUser && isValidLocale(dbUser.preferredLocale)) {
      const cookieStore = await cookies()
      cookieStore.set(LOCALE_COOKIE_NAME, dbUser.preferredLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
        httpOnly: false,
      })
    }
  } catch {
    // Non-fatal; fallback to current cookie/default
  }

  redirect(targetUrl)
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" })
}
