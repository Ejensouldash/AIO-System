import { Suspense } from "react"
import { PublicWorkRequestForm } from "./PublicWorkRequestForm"
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher"

export const metadata = {
  title: "Submit Facilities Work Request | LWI BLUE",
  description: "Public Work Request Form for plant and facility repairs (AIO-FMS-QR01)",
}

export default function PublicWorkRequestPage() {
  return (
    <div className="min-h-screen bg-slate-100 py-6 sm:py-12 px-4 sm:px-6">
      <div className="max-w-xl mx-auto flex justify-end mb-3">
        <LanguageSwitcher variant="standalone" />
      </div>
      <Suspense fallback={
        <div className="flex justify-center items-center py-24">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }>
        <PublicWorkRequestForm />
      </Suspense>
    </div>
  )
}
