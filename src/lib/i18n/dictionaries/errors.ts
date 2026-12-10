export const errorsEn = {
  unauthorized: "Unauthorized. Please log in again.",
  forbidden: "You do not have permission to perform this action.",
  fullNameRequired: "Full Name is required.",
  failedToUpdateProfile: "Failed to update profile.",
  invalidLocale: "Invalid language selection.",
  notFound: "Record not found.",
  invalidInput: "Please check your input and try again.",
  serverError: "An unexpected server error occurred.",
} as const

export const errorsMs: Record<keyof typeof errorsEn, string> = {
  unauthorized: "Tidak dibenarkan. Sila log masuk semula.",
  forbidden: "Anda tidak mempunyai kebenaran untuk tindakan ini.",
  fullNameRequired: "Nama penuh diperlukan.",
  failedToUpdateProfile: "Gagal mengemas kini profil.",
  invalidLocale: "Pilihan bahasa tidak sah.",
  notFound: "Rekod tidak ditemui.",
  invalidInput: "Sila semak maklumat yang dimasukkan dan cuba lagi.",
  serverError: "Ralat pelayan tidak dijangka berlaku.",
}
