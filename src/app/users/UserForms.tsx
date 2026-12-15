"use client"

import { useState } from "react"
import { createUser, deleteUser, updateUser, resetUserPassword } from "@/app/actions/user"
import { AlertCircle, Trash2, UserPlus, X, Edit3, KeyRound, FileSignature, CheckCircle2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { UserSignatureModal } from "./UserSignatureModal"
import { useI18n } from "@/components/i18n/I18nProvider"

export function AddUserForm({ branches, units }: { branches: any[], units: any[] }) {
  const router = useRouter()
  const { pick } = useI18n()
  const [error, setError] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    const formData = new FormData(e.currentTarget)
    const res = await createUser(formData)
    
    if (!res.success) setError(res.error || pick("Failed to create user", "Gagal mencipta pengguna"))
    else {
      setIsOpen(false)
      router.refresh()
    }
  }

  const filteredUnits = units.filter(u => u.branchId === selectedBranch)

  if (!isOpen) {
    return (
      <button onClick={() => setIsOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center">
        <UserPlus className="h-4 w-4 mr-2" />
        {pick("Add New User", "Tambah Pengguna Baru")}
      </button>
    )
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-100 mb-8 animate-in slide-in-from-top-4 duration-300 relative">
      <button onClick={() => setIsOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
        <X className="h-5 w-5" />
      </button>
      <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
        <UserPlus className="h-5 w-5 mr-2 text-blue-500" /> {pick("Register New Employee", "Daftar Pekerja Baru")}
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg flex items-center border border-red-100"><AlertCircle className="h-4 w-4 mr-2" />{error}</div>}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Full Name", "Nama Penuh")}</label>
            <input type="text" name="name" required className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Email Address", "Alamat E-mel")}</label>
            <input type="email" name="email" required className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Google Calendar Email (Optional)", "E-mel Google Calendar (Pilihan)")}</label>
            <input type="email" name="googleEmail" placeholder={pick("For event auto-sync", "Untuk segerak acara automatik")} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Role", "Peranan")}</label>
            <select name="role" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white">
              <option value="STAFF">{pick("Staff (Standard)", "Staf (Standard)")}</option>
              <option value="SUPERVISOR">{pick("Supervisor", "Penyelia")}</option>
              <option value="SUPERADMIN">{pick("SuperAdmin", "Pentadbir Utama")}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Temporary Password", "Kata Laluan Sementara")}</label>
            <input type="text" name="password" defaultValue="P@ssword123" required className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Branch", "Cawangan")}</label>
            <select name="branchId" onChange={(e) => setSelectedBranch(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white">
              <option value="">{pick("-- No Branch --", "-- Tiada Cawangan --")}</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Department / Unit", "Jabatan / Unit")}</label>
            <select name="unitId" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white" disabled={!selectedBranch}>
              <option value="">{pick("-- No Unit --", "-- Tiada Unit --")}</option>
              {filteredUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-medium shadow-sm transition-colors">
            {pick("Create User", "Cipta Pengguna")}
          </button>
        </div>
      </form>
    </div>
  )
}

export function DeleteUserButton({ id, currentUserId }: { id: string, currentUserId: string }) {
  const router = useRouter()
  const { pick, t } = useI18n()

  const handleDelete = async () => {
    if (id === currentUserId) return alert(pick("You cannot delete yourself.", "Anda tidak boleh memadam akaun anda sendiri."))
    if (!confirm(pick("Are you sure you want to delete this user? This action cannot be undone.", "Adakah anda pasti ingin memadam pengguna ini? Tindakan ini tidak boleh dibatalkan."))) return
    
    const res = await deleteUser(id)
    if (!res.success) alert(`${t("common.errorPrefix")}: ${res.error}`)
    else router.refresh()
  }

  return (
    <button 
      onClick={handleDelete} 
      disabled={id === currentUserId}
      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
      title={id === currentUserId ? pick("Cannot delete active session", "Tidak boleh memadam sesi aktif") : pick("Delete user", "Padam pengguna")}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  )
}

export function EditUserButton({ user, branches, units }: { user: any, branches: any[], units: any[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const { pick } = useI18n()

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-2"
        title={pick("Edit User", "Sunting Pengguna")}
      >
        <Edit3 className="h-4 w-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in text-left whitespace-normal">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-bold text-gray-900 text-lg flex items-center">
                <Edit3 className="h-5 w-5 mr-2 text-blue-500" /> {pick("Edit Employee", "Sunting Pekerja")}: {user.name}
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 bg-white hover:bg-gray-100 rounded-full p-2 transition-colors border border-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto overflow-x-hidden space-y-8">
              <EditProfileForm user={user} branches={branches} units={units} onClose={() => setIsOpen(false)} />
              
              <hr className="border-gray-100" />

              <EditSignatureSection user={user} />
              
              <hr className="border-gray-100" />
              
              <ResetPasswordForm userId={user.id} onClose={() => setIsOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function EditProfileForm({ user, branches, units, onClose }: { user: any, branches: any[], units: any[], onClose: () => void }) {
  const router = useRouter()
  const { pick } = useI18n()
  const [error, setError] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState(user.branchId || "")

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsPending(true)
    const formData = new FormData(e.currentTarget)
    const res = await updateUser(user.id, formData)
    
    setIsPending(false)
    if (!res.success) setError(res.error || pick("Failed to update user", "Gagal mengemas kini pengguna"))
    else {
      onClose()
      router.refresh()
    }
  }

  const filteredUnits = units.filter(u => u.branchId === selectedBranch)

  return (
    <form onSubmit={handleUpdate} className="space-y-4">
      <h4 className="font-semibold text-gray-800">{pick("Profile Information", "Maklumat Profil")}</h4>
      {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg flex items-center border border-red-100"><AlertCircle className="h-4 w-4 mr-2" />{error}</div>}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Full Name", "Nama Penuh")}</label>
          <input type="text" name="name" defaultValue={user.name} required className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Email Address", "Alamat E-mel")}</label>
          <input type="email" name="email" defaultValue={user.email} required className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Google Calendar Email (Optional)", "E-mel Google Calendar (Pilihan)")}</label>
          <input type="email" name="googleEmail" defaultValue={user.googleEmail || ""} placeholder={pick("For event auto-sync", "Untuk segerak acara automatik")} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Role", "Peranan")}</label>
          <select name="role" defaultValue={user.role} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white">
            <option value="STAFF">{pick("Staff (Standard)", "Staf (Standard)")}</option>
            <option value="SUPERVISOR">{pick("Supervisor", "Penyelia")}</option>
            <option value="SUPERADMIN">{pick("SuperAdmin", "Pentadbir Utama")}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Branch", "Cawangan")}</label>
          <select name="branchId" value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white">
            <option value="">{pick("-- No Branch --", "-- Tiada Cawangan --")}</option>
            {branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{pick("Department / Unit", "Jabatan / Unit")}</label>
          <select name="unitId" defaultValue={user.unitId || ""} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white" disabled={!selectedBranch}>
            <option value="">{pick("-- No Unit --", "-- Tiada Unit --")}</option>
            {filteredUnits.map((u: any) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button disabled={isPending} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-medium shadow-sm transition-colors disabled:opacity-70">
          {isPending ? pick("Updating...", "Mengemas kini...") : pick("Update Profile", "Kemas Kini Profil")}
        </button>
      </div>
    </form>
  )
}

function ResetPasswordForm({ userId, onClose }: { userId: string, onClose: () => void }) {
  const { pick } = useI18n()
  const [error, setError] = useState("")
  const [isPending, setIsPending] = useState(false)

  const handlePasswordReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsPending(true)
    const formData = new FormData(e.currentTarget)
    const res = await resetUserPassword(userId, formData)
    
    setIsPending(false)
    if (!res.success) setError(res.error || pick("Failed to reset password", "Gagal menetapkan semula kata laluan"))
    else {
      alert(pick("Password reset successfully!", "Kata laluan berjaya ditetapkan semula!"))
      onClose()
    }
  }

  return (
    <form onSubmit={handlePasswordReset} className="space-y-4 bg-red-50/50 p-4 rounded-xl border border-red-100">
      <h4 className="font-semibold text-red-800 flex items-center">
        <KeyRound className="h-4 w-4 mr-2" /> {pick("Security: Reset Password", "Keselamatan: Tetapkan Semula Kata Laluan")}
      </h4>
      {error && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-center border border-red-100"><AlertCircle className="h-3 w-3 mr-2" />{error}</div>}
      
      <div className="flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-bold text-red-700 mb-1">{pick("New Password (Min 6 chars)", "Kata Laluan Baru (Min 6 aksara)")}</label>
          <input type="text" name="newPassword" required minLength={6} placeholder={pick("Enter new password", "Masukkan kata laluan baru")} className="w-full px-3 py-2 border border-red-200 rounded-md text-sm outline-none focus:ring-1 focus:ring-red-500" />
        </div>
        <button disabled={isPending} type="submit" className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors disabled:opacity-70 whitespace-nowrap">
          {isPending ? pick("Resetting...", "Menetapkan semula...") : pick("Reset Password", "Tetapkan Semula Kata Laluan")}
        </button>
      </div>
      <p className="text-xs text-red-600/80">
        {pick(
          "This will immediately overwrite the user's current password. They will be required to log in with this new password.",
          "Ini akan menimpa kata laluan semasa pengguna serta-merta. Mereka perlu log masuk dengan kata laluan baru ini."
        )}
      </p>
    </form>
  )
}

function EditSignatureSection({ user }: { user: any }) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { pick } = useI18n()

  return (
    <div className="space-y-4 bg-purple-50/40 p-4 rounded-xl border border-purple-100">
      <div className="flex justify-between items-center">
        <h4 className="font-semibold text-purple-950 flex items-center text-sm">
          <FileSignature className="h-4 w-4 mr-2 text-purple-600" /> {pick("Digital Signature", "Tandatangan Digital")}
        </h4>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors shadow-sm flex items-center gap-1 cursor-pointer"
        >
          <FileSignature className="w-3.5 h-3.5" />
          {user.signatureUrl ? pick("Change Signature", "Ubah Tandatangan") : pick("Register Signature", "Daftar Tandatangan")}
        </button>
      </div>

      {user.signatureUrl ? (
        <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-purple-100">
          <div className="h-16 w-32 bg-gray-50 rounded border border-gray-200 p-1 flex items-center justify-center">
            <img src={user.signatureUrl} alt="" className="max-h-full max-w-full object-contain" />
          </div>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-200 mb-1">
              <CheckCircle2 className="w-3 h-3 mr-1 text-green-600" /> {pick("Stored in Cloudflare R2", "Disimpan dalam Cloudflare R2")}
            </span>
            <p className="text-xs text-gray-500">
              {pick(
                "This digital signature is automatically applied to operational approvals and staff forms.",
                "Tandatangan digital ini digunakan secara automatik untuk kelulusan operasi dan borang staf."
              )}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-purple-700/80">
          {pick(
            "This user does not have a digital signature yet. Click the button above to record their signature.",
            "Pengguna ini belum mempunyai tandatangan digital. Klik butang di atas untuk merekod tandatangan mereka."
          )}
        </p>
      )}

      {isModalOpen && (
        <UserSignatureModal user={user} onClose={() => setIsModalOpen(false)} />
      )}
    </div>
  )
}

