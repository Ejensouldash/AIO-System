"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, Building2, Check, Edit3, Loader2, MapPin, Network, Plus, Trash2, Users, X } from "lucide-react"
import { deleteBranch, deleteUnit, saveBranch, saveUnit } from "@/app/actions/organization"
import { useI18n } from "@/components/i18n/I18nProvider"

type BranchRow = { id: string; name: string; location: string | null; unitCount: number; userCount: number }
type UnitRow = { id: string; name: string; branchId: string; branchName: string; userCount: number }

const inputClass =
  "w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500 bg-white"

export function OrganizationClient({ branches, units }: { branches: BranchRow[]; units: UnitRow[] }) {
  const { pick } = useI18n()
  const [branchFilter, setBranchFilter] = useState("")

  const visibleUnits = useMemo(
    () => (branchFilter ? units.filter(u => u.branchId === branchFilter) : units),
    [units, branchFilter],
  )

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Branches */}
      <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        <header className="p-5 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-indigo-500" />
          <h3 className="font-semibold text-gray-800">{pick("Branches", "Cawangan")}</h3>
          <span className="ml-auto text-xs font-semibold text-gray-500">{branches.length}</span>
        </header>
        <div className="p-5 border-b border-gray-100">
          <BranchEditor onDone={() => {}} />
        </div>
        <ul className="divide-y divide-gray-100 overflow-y-auto max-h-[520px]">
          {branches.length === 0 && (
            <li className="p-6 text-center text-sm text-gray-500">{pick("No branches yet.", "Belum ada cawangan.")}</li>
          )}
          {branches.map(branch => (
            <BranchItem key={branch.id} branch={branch} />
          ))}
        </ul>
      </section>

      {/* Departments / Units */}
      <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        <header className="p-5 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
          <Network className="h-5 w-5 text-emerald-500" />
          <h3 className="font-semibold text-gray-800">{pick("Departments / Units", "Jabatan / Unit")}</h3>
          <select
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            className="ml-auto px-2 py-1 border border-gray-300 rounded-md text-xs bg-white"
            aria-label={pick("Filter by branch", "Tapis mengikut cawangan")}
          >
            <option value="">{pick("All branches", "Semua cawangan")}</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </header>
        <div className="p-5 border-b border-gray-100">
          {branches.length === 0 ? (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg p-3">
              {pick("Create a branch first before adding departments.", "Cipta cawangan dahulu sebelum menambah jabatan.")}
            </p>
          ) : (
            <UnitEditor branches={branches} defaultBranchId={branchFilter} onDone={() => {}} />
          )}
        </div>
        <ul className="divide-y divide-gray-100 overflow-y-auto max-h-[520px]">
          {visibleUnits.length === 0 && (
            <li className="p-6 text-center text-sm text-gray-500">{pick("No departments yet.", "Belum ada jabatan.")}</li>
          )}
          {visibleUnits.map(unit => (
            <UnitItem key={unit.id} unit={unit} branches={branches} />
          ))}
        </ul>
      </section>
    </div>
  )
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null
  return (
    <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg flex items-start border border-red-100">
      <AlertCircle className="h-4 w-4 mr-2 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  )
}

function BranchEditor({ branch, onDone, onCancel }: { branch?: BranchRow; onDone: () => void; onCancel?: () => void }) {
  const { pick } = useI18n()
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setError("")
    startTransition(async () => {
      const res = await saveBranch(data)
      if (!res.success) return setError(res.error)
      if (!branch) form.reset()
      onDone()
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBox message={error} />
      {branch && <input type="hidden" name="id" value={branch.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
        <input name="name" required defaultValue={branch?.name} placeholder={pick("Branch name *", "Nama cawangan *")} className={inputClass} />
        <input name="location" defaultValue={branch?.location || ""} placeholder={pick("Location (optional)", "Lokasi (pilihan)")} className={inputClass} />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : branch ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {branch ? pick("Save", "Simpan") : pick("Add", "Tambah")}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50" title={pick("Cancel", "Batal")}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

function UnitEditor({
  unit,
  branches,
  defaultBranchId,
  onDone,
  onCancel,
}: {
  unit?: UnitRow
  branches: BranchRow[]
  defaultBranchId?: string
  onDone: () => void
  onCancel?: () => void
}) {
  const { pick } = useI18n()
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setError("")
    startTransition(async () => {
      const res = await saveUnit(data)
      if (!res.success) return setError(res.error)
      if (!unit) (form.elements.namedItem("name") as HTMLInputElement).value = ""
      onDone()
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <ErrorBox message={error} />
      {unit && <input type="hidden" name="id" value={unit.id} />}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
        <input name="name" required defaultValue={unit?.name} placeholder={pick("Department name *", "Nama jabatan *")} className={inputClass} />
        <select name="branchId" required defaultValue={unit?.branchId || defaultBranchId || ""} key={defaultBranchId} className={inputClass}>
          <option value="" disabled>{pick("-- Select branch --", "-- Pilih cawangan --")}</option>
          {branches.map(b => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : unit ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {unit ? pick("Save", "Simpan") : pick("Add", "Tambah")}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50" title={pick("Cancel", "Batal")}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      {unit && unit.userCount > 0 && (
        <p className="text-xs text-gray-500">
          {pick(
            "Moving this department to another branch also moves its users to that branch.",
            "Memindahkan jabatan ini ke cawangan lain juga akan memindahkan penggunanya ke cawangan tersebut.",
          )}
        </p>
      )}
    </form>
  )
}

function useDelete(action: (id: string) => Promise<{ success: true } | { success: false; error: string }>) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const run = (id: string, confirmText: string) => {
    if (!window.confirm(confirmText)) return
    setError("")
    startTransition(async () => {
      const res = await action(id)
      if (!res.success) return setError(res.error)
      router.refresh()
    })
  }
  return { pending, error, run }
}

function BranchItem({ branch }: { branch: BranchRow }) {
  const { pick } = useI18n()
  const [editing, setEditing] = useState(false)
  const del = useDelete(deleteBranch)

  if (editing) {
    return (
      <li className="p-4 bg-blue-50/40">
        <BranchEditor branch={branch} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </li>
    )
  }

  return (
    <li className="p-4 hover:bg-gray-50 transition-colors">
      <div className="flex justify-between items-center gap-3">
        <div className="min-w-0">
          <div className="font-medium text-gray-900 truncate">{branch.name}</div>
          <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{branch.location || pick("No location", "Tiada lokasi")}</span>
            <span className="inline-flex items-center gap-1"><Network className="h-3 w-3" />{branch.unitCount} {pick("departments", "jabatan")}</span>
            <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{branch.userCount} {pick("users", "pengguna")}</span>
          </div>
        </div>
        <div className="flex items-center shrink-0">
          <button onClick={() => setEditing(true)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded" title={pick("Edit", "Sunting")}>
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => del.run(branch.id, pick(`Delete branch "${branch.name}"?`, `Padam cawangan "${branch.name}"?`))}
            disabled={del.pending}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-40"
            title={pick("Delete", "Padam")}
          >
            {del.pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {del.error && <div className="mt-2"><ErrorBox message={del.error} /></div>}
    </li>
  )
}

function UnitItem({ unit, branches }: { unit: UnitRow; branches: BranchRow[] }) {
  const { pick } = useI18n()
  const [editing, setEditing] = useState(false)
  const del = useDelete(deleteUnit)

  if (editing) {
    return (
      <li className="p-4 bg-emerald-50/40">
        <UnitEditor unit={unit} branches={branches} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </li>
    )
  }

  return (
    <li className="p-4 hover:bg-gray-50 transition-colors">
      <div className="flex justify-between items-center gap-3">
        <div className="min-w-0">
          <div className="font-medium text-gray-900 truncate">{unit.name}</div>
          <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" />{unit.branchName}</span>
            <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{unit.userCount} {pick("users", "pengguna")}</span>
          </div>
        </div>
        <div className="flex items-center shrink-0">
          <button onClick={() => setEditing(true)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded" title={pick("Edit", "Sunting")}>
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => del.run(unit.id, pick(`Delete department "${unit.name}"?`, `Padam jabatan "${unit.name}"?`))}
            disabled={del.pending}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-40"
            title={pick("Delete", "Padam")}
          >
            {del.pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {del.error && <div className="mt-2"><ErrorBox message={del.error} /></div>}
    </li>
  )
}
