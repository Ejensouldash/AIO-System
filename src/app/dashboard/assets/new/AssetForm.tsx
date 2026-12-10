"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/navigation"
import { createAsset, createAssetDepartment, createAssetLocation, uploadAssetPhotoAction } from "@/app/actions/asset"
import { Save, ArrowLeft, Loader2, Camera, Upload, X, Image as ImageIcon, Building2, MapPin, Plus } from "lucide-react"
import Link from "next/link"
import { CameraCaptureModal } from "@/components/forms/CameraCaptureModal"
import { useI18n } from "@/components/i18n/I18nProvider"

export function AssetForm({ departments: initialDepartments, locations: initialLocations }: { departments: any[], locations: any[] }) {
  const router = useRouter()
  const { pick } = useI18n()
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<any>({
    defaultValues: {
      condition: "Good"
    }
  })
  
  const [departments, setDepartments] = useState<any[]>(initialDepartments)
  const [locations, setLocations] = useState<any[]>(initialLocations)
  const [showAddDept, setShowAddDept] = useState(false)
  const [newDeptName, setNewDeptName] = useState("")
  const [newDeptCode, setNewDeptCode] = useState("")
  const [savingDept, setSavingDept] = useState(false)
  const [showAddLoc, setShowAddLoc] = useState(false)
  const [newLocName, setNewLocName] = useState("")
  const [newLocBlock, setNewLocBlock] = useState("")
  const [savingLoc, setSavingLoc] = useState(false)

  const handleQuickAddDepartment = async () => {
    if (!newDeptName.trim()) return
    setSavingDept(true)
    const res = await createAssetDepartment({ name: newDeptName, code: newDeptCode || null })
    setSavingDept(false)
    if (res.success) {
      setDepartments(prev => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)))
      setValue("departmentId", res.data.id, { shouldValidate: true })
      setNewDeptName("")
      setNewDeptCode("")
      setShowAddDept(false)
    } else {
      alert(res.error)
    }
  }

  const handleQuickAddLocation = async () => {
    if (!newLocName.trim()) return
    setSavingLoc(true)
    const res = await createAssetLocation({ name: newLocName, block: newLocBlock || null })
    setSavingLoc(false)
    if (res.success) {
      setLocations(prev => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)))
      setValue("locationId", res.data.id)
      setNewLocName("")
      setNewLocBlock("")
      setShowAddLoc(false)
    } else {
      alert(res.error)
    }
  }
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)

  const handleCapturePhoto = (file: File, previewUrl: string) => {
    setPhotoFile(file)
    setPhotoPreview(previewUrl)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleRemovePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  const onSubmit = async (data: any) => {
    setIsSubmitting(true)
    try {
      let uploadedUrl: string | null = null

      if (photoFile) {
        const formData = new FormData()
        formData.append("photo", photoFile)
        const uploadRes = await uploadAssetPhotoAction(formData)
        if (uploadRes.success && uploadRes.url) {
          uploadedUrl = uploadRes.url
        }
      }

      const payload = {
        name: data.name?.trim(),
        brand: data.brand?.trim() || null,
        serialNumber: data.serialNumber?.trim() || null,
        condition: data.condition || "Good",
        departmentId: data.departmentId || null,
        locationId: data.locationId || null,
        imageUrl: uploadedUrl,
      }

      const result = await createAsset(payload)
      if (result.success) {
        alert(pick("Asset registered successfully!", "Aset berjaya didaftarkan!"))
        router.push("/dashboard/assets/list")
      } else {
        alert(result.error || pick("Failed to register asset.", "Gagal mendaftar aset."))
        setIsSubmitting(false)
      }
    } catch (err: any) {
      alert(err.message || pick("An unexpected error occurred.", "Ralat tidak dijangka telah berlaku."))
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden max-w-4xl">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {pick("Register New Asset", "Daftar Aset Baru")}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {pick(
                "Fill in the asset information according to company asset registry standards.",
                "Isi maklumat aset mengikut piawaian daftar aset syarikat."
              )}
            </p>
          </div>
          <Link 
            href="/dashboard/assets/list" 
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 flex items-center transition bg-white text-slate-700 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" /> {pick("Back to List", "Kembali ke Senarai")}
          </Link>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Row 1: Department & Item Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {pick("Department", "Jabatan")} <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddDept(v => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:text-teal-700"
                >
                  <Plus className="w-3.5 h-3.5" /> {showAddDept ? pick("Close", "Tutup") : pick("Add Department", "Tambah Jabatan")}
                </button>
              </div>
              <div className="relative">
                <select 
                  {...register("departmentId", { required: true })} 
                  className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 bg-white font-medium text-sm text-slate-800"
                >
                  <option value="">{pick("-- Select Department --", "-- Pilih Jabatan --")}</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.code ? `${d.code} — ${d.name}` : d.name}</option>
                  ))}
                </select>
              </div>
              {showAddDept && (
                <div className="mt-2 p-3 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newDeptCode}
                      onChange={e => setNewDeptCode(e.target.value.toUpperCase())}
                      placeholder={pick("Code (e.g. ENG)", "Kod (cth. ENG)")}
                      maxLength={10}
                      className="col-span-1 px-2.5 py-2 text-xs font-mono font-bold uppercase border border-teal-200 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      value={newDeptName}
                      onChange={e => setNewDeptName(e.target.value)}
                      placeholder={pick("Department Name", "Nama Jabatan")}
                      className="col-span-2 px-2.5 py-2 text-xs font-medium border border-teal-200 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddDept(false)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700"
                    >
                      {pick("Cancel", "Batal")}
                    </button>
                    <button
                      type="button"
                      disabled={savingDept || !newDeptName.trim()}
                      onClick={handleQuickAddDepartment}
                      className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-[11px] font-bold"
                    >
                      {savingDept ? pick("Saving...", "Menyimpan...") : pick("Save Department", "Simpan Jabatan")}
                    </button>
                  </div>
                </div>
              )}
              {errors.departmentId && (
                <p className="text-xs text-red-500 font-semibold mt-1">
                  {pick("Please select a department.", "Sila pilih jabatan.")}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {pick("Item (Asset Name)", "Item (Nama Aset)")} <span className="text-red-500">*</span>
              </label>
              <input 
                type="text" 
                placeholder={pick("e.g. Handphone, Meja, Dell Laptop...", "cth. Telefon Bimbit, Meja, Komputer Riba Dell...")}
                {...register("name", { required: true })} 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 text-sm font-semibold text-slate-900"
              />
              {errors.name && (
                <p className="text-xs text-red-500 font-semibold mt-1">
                  {pick("Asset item name is required.", "Nama item aset diperlukan.")}
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Brand & Barcode / Serial Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {pick("Brand", "Jenama")}
              </label>
              <input 
                type="text" 
                placeholder={pick("e.g. Samsung, HP, Amgrass...", "cth. Samsung, HP, Amgrass...")}
                {...register("brand")} 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 text-sm font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {pick("Barcode / Serial Number", "Kod Bar / Nombor Siri")}
              </label>
              <input 
                type="text" 
                placeholder={pick("e.g. GRN 359122728149930, MJ-001...", "cth. GRN 359122728149930, MJ-001...")}
                {...register("serialNumber")} 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 text-sm font-mono font-medium text-slate-800"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {pick(
                  "Leave blank if no serial code or barcode is present on the asset.",
                  "Biarkan kosong jika tiada kod siri atau kod bar pada aset."
                )}
              </p>
            </div>
          </div>

          {/* Row 3: Location & Condition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {pick("Location", "Lokasi")}
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddLoc(v => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:text-teal-700"
                >
                  <Plus className="w-3.5 h-3.5" /> {showAddLoc ? pick("Close", "Tutup") : pick("Add Location", "Tambah Lokasi")}
                </button>
              </div>
              <select 
                {...register("locationId")} 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 bg-white font-medium text-sm text-slate-800"
              >
                <option value="">{pick("-- Select Location --", "-- Pilih Lokasi --")}</option>
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
              {showAddLoc && (
                <div className="mt-2 p-3 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newLocName}
                      onChange={e => setNewLocName(e.target.value)}
                      placeholder={pick("Location Name", "Nama Lokasi")}
                      className="col-span-2 px-2.5 py-2 text-xs font-medium border border-teal-200 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      value={newLocBlock}
                      onChange={e => setNewLocBlock(e.target.value)}
                      placeholder={pick("Block / Area", "Blok / Kawasan")}
                      className="col-span-1 px-2.5 py-2 text-xs font-medium border border-teal-200 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddLoc(false)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700"
                    >
                      {pick("Cancel", "Batal")}
                    </button>
                    <button
                      type="button"
                      disabled={savingLoc || !newLocName.trim()}
                      onClick={handleQuickAddLocation}
                      className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-[11px] font-bold"
                    >
                      {savingLoc ? pick("Saving...", "Menyimpan...") : pick("Save Location", "Simpan Lokasi")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {pick("Condition", "Keadaan")}
              </label>
              <select 
                {...register("condition")} 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-teal-500 focus:border-teal-500 bg-white font-bold text-sm text-slate-800"
              >
                <option value="Good">{pick("Good", "Baik")}</option>
                <option value="Usable">{pick("Usable", "Boleh Diguna")}</option>
                <option value="Bad">{pick("Bad (Requires Maintenance)", "Rosak (Perlu Penyelenggaraan)")}</option>
                <option value="Unused">{pick("Unused / Disposed", "Tidak Digunakan / Dilupuskan")}</option>
              </select>
            </div>
          </div>

          {/* Row 4: Photo / Camera Feature (Requirement 5) */}
          <div className="pt-4 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {pick("Asset Photo", "Gambar Aset")}
            </label>
            
            {photoPreview ? (
              <div className="flex items-start gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <img 
                  src={photoPreview} 
                  alt={pick("Asset Preview", "Pratonton Aset")} 
                  className="w-28 h-28 object-cover rounded-xl border border-slate-200 shadow-xs" 
                />
                <div className="flex-1 space-y-2">
                  <p className="text-xs font-bold text-emerald-700">
                    {pick("Photo captured & attached", "Gambar diambil & dilampirkan")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {pick("This photo will be saved with the asset record.", "Gambar ini akan disimpan bersama rekod aset.")}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition"
                    >
                      {pick("Retake", "Ambil Semula")}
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
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Camera Capture Trigger */}
                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="p-5 border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 hover:bg-teal-50 rounded-2xl flex flex-col items-center justify-center gap-2 transition group text-teal-800"
                >
                  <div className="p-3 bg-white rounded-full shadow-xs group-hover:scale-110 transition-transform">
                    <Camera className="w-6 h-6 text-teal-600" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider">{pick("Open Camera", "Buka Kamera")}</span>
                  <span className="text-[11px] text-slate-400">
                    {pick("Snap photo with mobile camera or webcam", "Ambil gambar menggunakan kamera telefon atau webcam")}
                  </span>
                </button>

                {/* Upload from Gallery / Device */}
                <label className="p-5 border-2 border-dashed border-slate-200 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-100/60 rounded-2xl flex flex-col items-center justify-center gap-2 transition cursor-pointer text-slate-700 group">
                  <div className="p-3 bg-white rounded-full shadow-xs group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-slate-500" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {pick("Upload from Device", "Muat Naik dari Peranti")}
                  </span>
                  <span className="text-[11px] text-slate-400">{pick("JPG, PNG, or WEBP photo", "Gambar JPG, PNG, atau WEBP")}</span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleFileChange} 
                  />
                </label>
              </div>
            )}
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-6 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link 
            href="/dashboard/assets/list" 
            className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            {pick("Cancel", "Batal")}
          </Link>
          <button 
            disabled={isSubmitting} 
            type="submit" 
            className="bg-teal-600 hover:bg-teal-700 text-white px-7 py-2.5 rounded-xl text-xs font-bold transition flex items-center shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {pick("Register Asset", "Daftar Aset")}
          </button>
        </div>
      </form>

      {/* Camera Capture Modal */}
      <CameraCaptureModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCapturePhoto}
        title={pick("Capture Asset Photo", "Ambil Gambar Aset")}
      />
    </>
  )
}
