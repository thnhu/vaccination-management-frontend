import { useEffect, useState } from 'react'
import { getAllVaccines, getVaccine, createVaccine, deactivateVaccine, addDoseSchedule, assignDisease } from '@/lib/api/vaccines'
import { getAllDiseases } from '@/lib/api/diseases'
import type { VaccineSummary, VaccineResponse } from '@/lib/types/vaccine'
import type { DiseaseResponse } from '@/lib/api/diseases'
import type { VaccineCategory } from '@/lib/types/enums'
import { apiErrorMessage, isEndpointMissing } from '@/lib/utils/errorMessages'
import { isNonNegativeInt, isPositiveInt } from '@/lib/utils/validators'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'
import EmptyState from '@/components/ui/EmptyState'

const CATEGORIES: VaccineCategory[] = ['CHILD', 'ADULT', 'PREGNANT_WOMEN', 'ELDERLY', 'ALL_AGES']

export default function VaccineCatalog() {
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [diseases, setDiseases] = useState<DiseaseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<VaccineResponse | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState<VaccineCategory>('CHILD')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const [doseNumber, setDoseNumber] = useState('')
  const [daysAfter, setDaysAfter] = useState('')
  const [selectedDiseaseId, setSelectedDiseaseId] = useState('')
  const [diseasesMissing, setDiseasesMissing] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionBusy, setActionBusy] = useState(false)

  function load() {
    setLoading(true)
    getAllVaccines()
      .then(setVaccines)
      .catch(() => setError('Không thể tải danh mục vaccine.'))
      .finally(() => setLoading(false))

    // BE gap C4: /diseases does not exist yet. Only the "assign disease" picker needs it, so load it
    // separately and hide the picker on failure. Remove diseasesMissing once the BE adds the controller.
    getAllDiseases()
      .then((d) => { setDiseases(d); setDiseasesMissing(false) })
      .catch((err) => { if (isEndpointMissing(err)) setDiseasesMissing(true) })
  }

  useEffect(load, [])

  async function toggleExpand(id: number) {
    if (expandedId === id) {
      setExpandedId(null)
      setDetail(null)
      return
    }
    setExpandedId(id)
    setActionError('')
    try {
      setDetail(await getVaccine(id))
    } catch {
      setDetail(null)
    }
  }

  async function refreshDetail(id: number) {
    setDetail(await getVaccine(id))
    load()
  }

  async function handleCreate() {
    if (!newName.trim()) return
    setCreating(true)
    setCreateError('')
    try {
      await createVaccine({ name: newName.trim(), category: newCategory })
      setNewName('')
      setShowCreate(false)
      load()
    } catch (err: unknown) {
      setCreateError(apiErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  async function handleDeactivate(id: number) {
    setActionBusy(true)
    setActionError('')
    try {
      await deactivateVaccine(id)
      await refreshDetail(id)
    } catch (err: unknown) {
      setActionError(apiErrorMessage(err))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleAddDose(id: number) {
    const n = Number(doseNumber)
    if (!doseNumber) return
    if (!isPositiveInt(doseNumber)) {
      setActionError('Số mũi phải là số nguyên dương.')
      return
    }
    if (daysAfter && !isNonNegativeInt(daysAfter)) {
      setActionError('Số ngày sau mũi trước phải là số nguyên không âm.')
      return
    }
    setActionBusy(true)
    setActionError('')
    try {
      await addDoseSchedule(id, { doseNumber: n, daysAfterPrevious: daysAfter ? Number(daysAfter) : null })
      setDoseNumber('')
      setDaysAfter('')
      await refreshDetail(id)
    } catch (err: unknown) {
      setActionError(apiErrorMessage(err))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleAssignDisease(id: number) {
    const diseaseId = Number(selectedDiseaseId)
    if (!diseaseId) return
    setActionBusy(true)
    setActionError('')
    try {
      await assignDisease(id, diseaseId)
      setSelectedDiseaseId('')
      await refreshDetail(id)
    } catch (err: unknown) {
      setActionError(apiErrorMessage(err))
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Danh mục vaccine</h1>
          <p className="mt-1 text-sm text-gray-500">Quản lý vaccine, phác đồ và bệnh phòng ngừa.</p>
        </div>
        <button
          onClick={() => setShowCreate((s) => !s)}
          className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          + Tạo vaccine
        </button>
      </div>

      {showCreate && (
        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tên vaccine"
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100 sm:col-span-2"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as VaccineCategory)}
              className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {createError && <p role="alert" className="mt-2 text-sm text-red-600">{createError}</p>}
          <button
            onClick={handleCreate}
            disabled={!newName.trim() || creating}
            className="mt-3 rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
          >
            {creating ? 'Đang tạo...' : 'Lưu vaccine'}
          </button>
        </div>
      )}

      {loading && (
        <LoadingState />
      )}

      {error && <ErrorBanner message={error} className="mt-5" />}

      {!loading && !error && (
        <div className="mt-5 space-y-2">
          {vaccines.map((v) => (
            <div key={v.id} className="rounded-xl border border-gray-200 bg-white">
              <button
                onClick={() => toggleExpand(v.id)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <div>
                  <p className="font-semibold text-gray-900">{v.name}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{v.category} · {v.totalDoses} mũi</p>
                </div>
                <span className={`text-xs font-semibold ${v.active ? 'text-green-600' : 'text-gray-500'}`}>
                  {v.active ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </button>

              {expandedId === v.id && detail && (
                <div className="border-t border-gray-100 p-5">
                  {actionError && <p role="alert" className="mb-3 text-sm text-red-600">{actionError}</p>}

                  {/* Dose schedule */}
                  <h3 className="text-sm font-semibold text-gray-900">Phác đồ liều</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detail.doseSchedules.map((s) => (
                      <span key={s.doseNumber} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
                        Mũi {s.doseNumber}{s.daysAfterPrevious ? ` · +${s.daysAfterPrevious} ngày` : ''}
                      </span>
                    ))}
                    {detail.doseSchedules.length === 0 && <span className="text-xs text-gray-500">Chưa có mũi nào.</span>}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={doseNumber}
                      onChange={(e) => setDoseNumber(e.target.value)}
                      placeholder="Số mũi"
                      type="number"
                      className="w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      value={daysAfter}
                      onChange={(e) => setDaysAfter(e.target.value)}
                      placeholder="Số ngày sau mũi trước (bỏ trống nếu mũi 1)"
                      type="number"
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    />
                    <button
                      onClick={() => handleAddDose(v.id)}
                      disabled={actionBusy || !doseNumber}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      + Thêm
                    </button>
                  </div>

                  {/* Diseases */}
                  <h3 className="mt-5 text-sm font-semibold text-gray-900">Bệnh phòng ngừa</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detail.diseases.map((d) => (
                      <span key={d.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">{d.name}</span>
                    ))}
                    {detail.diseases.length === 0 && <span className="text-xs text-gray-500">Chưa gán bệnh nào.</span>}
                  </div>
                  {diseasesMissing ? (
                    <p className="mt-2 text-xs text-gray-500">Danh mục bệnh chưa được hệ thống hỗ trợ nên chưa thể gán bệnh.</p>
                  ) : (
                  <div className="mt-2 flex gap-2">
                    <select
                      value={selectedDiseaseId}
                      onChange={(e) => setSelectedDiseaseId(e.target.value)}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    >
                      <option value="">Chọn bệnh...</option>
                      {diseases.filter((d) => !detail.diseases.some((dd) => dd.id === d.id)).map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleAssignDisease(v.id)}
                      disabled={actionBusy || !selectedDiseaseId}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      + Gán
                    </button>
                  </div>
                  )}

                  {detail.active && (
                    <button
                      onClick={() => handleDeactivate(v.id)}
                      disabled={actionBusy}
                      className="mt-5 text-sm font-semibold text-red-600 hover:underline"
                    >
                      Ngừng cung cấp vaccine này
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {vaccines.length === 0 && (
            <EmptyState title="Chưa có vaccine nào trong danh mục." hint="Dùng nút “Tạo vaccine” để thêm vaccine đầu tiên." />
          )}
        </div>
      )}
    </div>
  )
}
