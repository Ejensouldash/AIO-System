"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { updateAsset, deleteAsset, uploadAssetPhotoAction } from "@/app/actions/asset"
import { 
  Edit2, 
  Trash2, 
  ArrowLeft, 
  Save, 
  X, 
  History, 
  Wrench, 
  Package, 
  Camera, 
  Upload, 
  Image as ImageIcon,
  Building2,
  MapPin,
  Tag,
  Loader2
} from "lucide-react"
import { QRCodeDisplay } from "./QRCodeDisplay"
import { CameraCaptureModal } from "@/components/forms/CameraCaptureModal"
import { useI18n } from "@/components/i18n/I18nProvider"
import { translateAssetCondition } from "@/lib/asset-constants"
import Link from "next/link"

export function AssetDetailClient({ asset, departments, locations }: { asset: any, departments: any[], locations: any[] }) {
  const router = useRouter()
  const { locale, pick, formatDate } = useI18n()
  const [isEditing, setIsEditing] = useState(false)
  const [activeTab, setActiveTab] = useState<"details" | "logs">("details")
  const [formData, setFormData] = useState(asset)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  // Camera & Photo State
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(asset.imageUrl || null)

  const handleCapturePhoto = (file: File, previewUrl: string) => {
    setNewPhotoFile(file)
    setPhotoPreview(previewUrl)
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setNewPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleRemovePhoto = () => {
    if (newPhotoFile && photoPreview) {
      URL.revokeObjectURL(photoPreview)
    }
    setNewPhotoFile(null)
    setPhotoPreview(null)
    setFormData((prev: any) => ({ ...prev, imageUrl: null }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      let finalImageUrl = formData.imageUrl

      if (newPhotoFile) {
        const uploadData = new FormData()
        uploadData.append("photo", newPhotoFile)
        const uploadRes = await uploadAssetPhotoAction(uploadData)
        if (uploadRes.success && uploadRes.url) {
          finalImageUrl = uploadRes.url
        }
      }

      const payload = {
        name: formData.name?.trim(),
        brand: formData.brand?.trim() || null,
        serialNumber: formData.serialNumber?.trim() || null,
        condition: formData.condition || "Good",
        departmentId: formData.departmentId || null,
        locationId: formData.locationId || null,
        imageUrl: finalImageUrl,
      }

      const result = await updateAsset(asset.id, payload)
      if (result.success) {
        alert(pick("Asset details updated successfully!", "Butiran aset berjaya dikemas kini!"))
        setIsEditing(false)
        router.refresh()
      } else {
        alert(result.error || pick("Failed to update asset.", "Gagal mengemas kini aset."))
      }
    } catch (err: any) {
      alert(err.message || pick("An error occurred while updating asset.", "Ralat berlaku semasa mengemas kini aset."))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (
      !confirm(
        pick(
          "Are you sure you want to permanently delete this asset? This action cannot be undone.",
          "Adakah anda pasti mahu memadam aset ini secara kekal? Tindakan ini tidak boleh dibatalkan."
        )
      )
    )
      return
    
    setIsDeleting(true)
    const result = await deleteAsset(asset.id)
    if (result.success) {
      alert(pick("Asset deleted successfully.", "Aset berjaya dipadam."))
      router.push("/dashboard/assets/list")
    } else {
      alert(result.error || pick("Failed to delete asset.", "Gagal memadam aset."))
      setIsDeleting(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link 
              href="/dashboard/assets/list" 
              className="text-slate-500 hover:text-slate-900 transition p-1.5 rounded-lg hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{asset.name}</h1>
          </div>
          
          <div className="flex flex-wrap items-center gap-2 text-sm ml-9">
            {/* Condition Badge */}
            {asset.condition === 'Good' && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {pick("Condition: Good", "Keadaan: Baik")}
              </span>
            )}
            {asset.condition === 'Usable' && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                {pick("Condition: Usable", "Keadaan: Boleh Diguna")}
              </span>
            )}
            {asset.condition === 'Bad' && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                {pick("Condition: Bad", "Keadaan: Rosak")}
              </span>
            )}
            {asset.condition === 'Unused' && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                {pick("Condition: Unused", "Keadaan: Tidak Digunakan")}
              </span>
            )}
            {asset.condition && !['Good', 'Usable', 'Bad', 'Unused'].includes(asset.condition) && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                {pick("Condition:", "Keadaan:")} {translateAssetCondition(asset.condition, locale)}
              </span>
            )}
            {!asset.condition && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {pick("No Condition Set", "Tiada Keadaan Ditetapkan")}
              </span>
            )}

            {/* Department Badge */}
            {asset.department?.name && (
              <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-bold border border-slate-200">
                {asset.department.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isEditing ? (
            <>
              <button 
                onClick={() => {
                  setFormData(asset)
                  setPhotoPreview(asset.imageUrl || null)
                  setNewPhotoFile(null)
                  setIsEditing(true)
                }} 
                className="flex items-center px-4 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-50 transition shadow-2xs text-xs"
              >
                <Edit2 className="w-3.5 h-3.5 mr-1.5" /> {pick("Edit Asset", "Sunting Aset")}
              </button>
              <button 
                onClick={handleDelete} 
                disabled={isDeleting} 
                className="flex items-center px-4 py-2 bg-white border border-red-200 rounded-xl text-red-600 font-bold hover:bg-red-50 transition shadow-2xs text-xs disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1.5" />} 
                {pick("Delete", "Padam")}
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => { 
                  setIsEditing(false)
                  setFormData(asset)
                  setPhotoPreview(asset.imageUrl || null)
                  setNewPhotoFile(null)
                }} 
                className="flex items-center px-4 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-50 transition shadow-2xs text-xs"
              >
                <X className="w-3.5 h-3.5 mr-1.5" /> {pick("Cancel", "Batal")}
              </button>
              <button 
                onClick={handleSave} 
                disabled={isSaving} 
                className="flex items-center px-5 py-2 bg-teal-600 border border-teal-700 rounded-xl text-white font-bold hover:bg-teal-700 transition shadow-2xs text-xs disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />} 
                {pick("Save Changes", "Simpan Perubahan")}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-6">
          <button 
            onClick={() => setActiveTab("details")}
            className={`pb-3 font-bold text-sm transition-colors border-b-2 ${activeTab === 'details' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            {pick("Asset Information", "Maklumat Aset")}
          </button>
          <button 
            onClick={() => setActiveTab("logs")}
            className={`pb-3 font-bold text-sm transition-colors border-b-2 ${activeTab === 'logs' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            {pick("Activity & Maintenance Logs", "Log Aktiviti & Penyelenggaraan")}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "details" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm flex items-center">
                  <Package className="w-4 h-4 mr-2 text-teal-600" /> {pick("Specifications & Registry", "Spesifikasi & Daftar")}
                </h3>
              </div>
              
              <div className="p-6 space-y-6">
                
                {/* Photo Preview & Edit */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    {pick("Asset Photo", "Gambar Aset")}
                  </label>
                  
                  {photoPreview ? (
                    <div className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <img 
                        src={photoPreview} 
                        alt={pick("Asset photo", "Gambar aset")} 
                        className="w-24 h-24 object-cover rounded-lg border border-slate-200 shadow-2xs" 
                      />
                      {isEditing && (
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-slate-700">{pick("Photo attached", "Gambar dilampirkan")}</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setIsCameraOpen(true)}
                              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition"
                            >
                              {pick("Retake with Camera", "Ambil Semula dengan Kamera")}
                            </button>
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-lg transition"
                            >
                              {pick("Remove", "Buang")}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setIsCameraOpen(true)}
                        className="p-4 border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 rounded-xl flex items-center justify-center gap-2 text-teal-800 font-bold text-xs transition"
                      >
                        <Camera className="w-4 h-4 text-teal-600" />
                        {pick("Take Photo (Camera)", "Ambil Gambar (Kamera)")}
                      </button>
                      <label className="p-4 border-2 border-dashed border-slate-200 hover:border-slate-400 bg-slate-50 rounded-xl flex items-center justify-center gap-2 text-slate-700 font-bold text-xs transition cursor-pointer">
                        <Upload className="w-4 h-4 text-slate-500" />
                        {pick("Upload from Device", "Muat Naik dari Peranti")}
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileInputChange} />
                      </label>
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400 font-medium flex items-center justify-center gap-2">
                      <ImageIcon className="w-4 h-4 text-slate-300" />
                      {pick("No photo uploaded for this asset.", "Tiada gambar dimuat naik untuk aset ini.")}
                    </div>
                  )}
                </div>

                {/* Form Fields matching Excel */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                  
                  {/* Item (Name) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Item (Asset Name)", "Item (Nama Aset)")}
                    </label>
                    {isEditing ? (
                      <input 
                        type="text" 
                        value={formData.name || ''} 
                        onChange={e => setFormData({ ...formData, name: e.target.value })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none text-sm font-semibold" 
                      />
                    ) : (
                      <p className="font-bold text-slate-900 text-sm">{asset.name}</p>
                    )}
                  </div>

                  {/* Brand */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Brand", "Jenama")}
                    </label>
                    {isEditing ? (
                      <input 
                        type="text" 
                        value={formData.brand || ''} 
                        onChange={e => setFormData({ ...formData, brand: e.target.value })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 outline-none text-sm font-medium" 
                      />
                    ) : (
                      <p className="font-medium text-slate-800 text-sm">{asset.brand || '—'}</p>
                    )}
                  </div>

                  {/* Barcode / Serial Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Barcode / Serial Number", "Kod Bar / Nombor Siri")}
                    </label>
                    {isEditing ? (
                      <input 
                        type="text" 
                        value={formData.serialNumber || ''} 
                        onChange={e => setFormData({ ...formData, serialNumber: e.target.value })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 outline-none font-mono text-sm" 
                      />
                    ) : (
                      <p className="font-mono font-bold text-slate-900 text-sm">{asset.serialNumber || '—'}</p>
                    )}
                  </div>

                  {/* Condition */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Condition", "Keadaan")}
                    </label>
                    {isEditing ? (
                      <select 
                        value={formData.condition || 'Good'} 
                        onChange={e => setFormData({ ...formData, condition: e.target.value })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 outline-none bg-white font-bold text-sm"
                      >
                        <option value="Good">{translateAssetCondition("Good", locale)}</option>
                        <option value="Usable">{translateAssetCondition("Usable", locale)}</option>
                        <option value="Bad">{translateAssetCondition("Bad", locale)}</option>
                        <option value="Unused">{translateAssetCondition("Unused", locale)}</option>
                      </select>
                    ) : (
                      <p className="font-bold text-slate-800 text-sm">{translateAssetCondition(asset.condition, locale)}</p>
                    )}
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Department", "Jabatan")}
                    </label>
                    {isEditing ? (
                      <select 
                        value={formData.departmentId || ''} 
                        onChange={e => setFormData({ ...formData, departmentId: e.target.value || null })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 outline-none bg-white text-sm"
                      >
                        <option value="">{pick("-- No Department --", "-- Tiada Jabatan --")}</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    ) : (
                      <p className="font-medium text-slate-900 text-sm">
                        {asset.department?.name || pick("Unassigned", "Belum Ditetapkan")}
                      </p>
                    )}
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      {pick("Location", "Lokasi")}
                    </label>
                    {isEditing ? (
                      <select 
                        value={formData.locationId || ''} 
                        onChange={e => setFormData({ ...formData, locationId: e.target.value || null })} 
                        className="w-full p-2.5 border rounded-lg focus:border-teal-500 outline-none bg-white text-sm"
                      >
                        <option value="">{pick("-- No Location --", "-- Tiada Lokasi --")}</option>
                        {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                    ) : (
                      <p className="font-medium text-slate-900 text-sm">
                        {asset.location?.name || pick("Unassigned", "Belum Ditetapkan")}
                      </p>
                    )}
                  </div>

                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            
            {/* QR Code Sticker Box */}
            <QRCodeDisplay assetId={asset.id} assetTag={asset.assetTag} assetName={asset.name} serialNumber={asset.serialNumber} departmentCode={asset.department?.code} />

            {/* Quick Metadata Box */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {pick("System Reference", "Rujukan Sistem")}
              </h4>
              <div className="text-xs space-y-2 text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">{pick("Internal ID:", "ID Dalaman:")}</span>
                  <span className="font-mono font-bold text-slate-700">{asset.assetTag}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{pick("Registered:", "Didaftarkan:")}</span>
                  <span>{formatDate(asset.createdAt, "medium")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{pick("Last Updated:", "Kemaskini Terakhir:")}</span>
                  <span>{formatDate(asset.updatedAt, "medium")}</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Tab: Maintenance Logs */}
      {activeTab === "logs" && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-900">
              {pick("Asset Maintenance History", "Sejarah Penyelenggaraan Aset")}
            </h3>
          </div>
          
          {asset.maintenance.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium text-sm">
                {pick("No maintenance records logged for this asset yet.", "Tiada rekod penyelenggaraan dicatatkan untuk aset ini lagi.")}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {asset.maintenance.map((log: any) => (
                <div key={log.id} className="flex gap-4 p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                  <div className="flex-shrink-0 mt-1">
                    <Wrench className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm text-slate-500 font-medium">{formatDate(log.date, "medium")}</span>
                    </div>
                    <p className="text-slate-800 font-medium text-sm">{log.description}</p>
                    {log.cost > 0 && (
                      <p className="text-xs font-bold text-red-600 mt-1">
                        {pick("Cost:", "Kos:")} RM {parseFloat(log.cost).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Camera Capture Modal */}
      <CameraCaptureModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCapturePhoto}
        title={pick("Capture Asset Photo", "Ambil Gambar Aset")}
      />
    </div>
  )
}
