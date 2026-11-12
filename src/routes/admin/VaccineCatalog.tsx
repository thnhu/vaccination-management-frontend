import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown, Info, Minus, Plus, TriangleAlert } from 'lucide-react'
import { getAllVaccines, getVaccine, createVaccine, deactivateVaccine, addDoseSchedule, assignDisease } from '@/lib/api/vaccines'
import { getAllDiseases } from '@/lib/api/diseases'
import { getAllManufacturers, type ManufacturerResponse } from '@/lib/api/manufacturers'
import VaccineContentForm from './VaccineContentForm'
import type { VaccineSummary, VaccineResponse } from '@/lib/types/vaccine'
import type { DiseaseResponse } from '@/lib/api/diseases'
import type { VaccineCategory } from '@/lib/types/enums'
import { apiErrorMessage, isEndpointMissing } from '@/lib/utils/errorMessages'
import { isNonNegativeInt, isPositiveInt } from '@/lib/utils/validators'
import { Badge } from '@/components/domain/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'
import Modal from '@/components/ui/Modal'

const CATEGORIES: VaccineCategory[] = ['CHILD', 'ADULT', 'PREGNANT_WOMEN', 'ELDERLY', 'ALL_AGES']
const CATEGORY_LABEL: Record<VaccineCategory, string> = {
  CHILD: 'Trẻ em',
  ADULT: 'Người lớn',
  PREGNANT_WOMEN: 'Phụ nữ mang thai',
  ELDERLY: 'Người cao tuổi',
  ALL_AGES: 'Mọi lứa tuổi',
}

const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-700'
const secondaryBtn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-500'

function StatusChip({ active }: { active: boolean }) {
  return active ? (
    <Badge label="Đang cung cấp" tone="success" Icon={CheckCircle2} />
  ) : (
    <Badge label="Ngừng cung cấp" tone="neutral" Icon={Minus} />
  )
}

export default function VaccineCatalog() {
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [diseases, setDiseases] = useState<DiseaseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [notice, setNotice] = useState('')

  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<VaccineResponse | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(false)
  const latestDetailId = useRef<number | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState<VaccineCategory>('CHILD')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const createBtnRef = useRef<HTMLButtonElement>(null)

  const [doseNumber, setDoseNumber] = useState('')
  const [daysAfter, setDaysAfter] = useState('')
  const [selectedDiseaseId, setSelectedDiseaseId] = useState('')
  // null = GET /manufacturers unavailable (older BE, C4) → the manufacturer field is hidden in the content form.
  const [manufacturers, setManufacturers] = useState<ManufacturerResponse[] | null>(null)
  const [diseasesMissing, setDiseasesMissing] = useState(false)
  const [actionError, setActionError] = useState('')
  const [doseError, setDoseError] = useState('')
  const [daysError, setDaysError] = useState('')
  const [diseaseError, setDiseaseError] = useState('')
  const [diseasesLoadFailed, setDiseasesLoadFailed] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const doseRef = useRef<HTMLInputElement>(null)

  const [deactivateTarget, setDeactivateTarget] = useState<VaccineResponse | null>(null)
  const [deactivateOpener, setDeactivateOpener] = useState<HTMLElement | null>(null)

  useEffect(() => {
    document.title = 'Danh mục vắc xin – Sổ Tiêm Chủng'
  }, [])

  function load() {
    setLoading(true)
    setError('')
    getAllVaccines()
      .then(setVaccines)
      .catch(() => setError('Không tải được danh mục vắc xin. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))

    // BE gap C4: /diseases does not exist yet. Only the "assign disease" picker needs it, so load it
    // separately and hide the picker on failure. Remove diseasesMissing once the BE adds the controller.
    getAllDiseases()
      .then((d) => { setDiseases(d); setDiseasesMissing(false); setDiseasesLoadFailed(false) })
      .catch((err) => {
        if (isEndpointMissing(err)) setDiseasesMissing(true)
        else setDiseasesLoadFailed(true)
      })

    // GET /manufacturers exists from BE `feature/public-catalog`+; on an older BE just hide the picker.
    getAllManufacturers().then(setManufacturers).catch(() => setManufacturers(null))
  }

  useEffect(load, [reloadKey])

  useEffect(() => {
    if (showCreate) nameRef.current?.focus()
  }, [showCreate])

  async function loadDetail(id: number) {
    setDetail(null)
    setDetailError(false)
    setDetailLoading(true)
    latestDetailId.current = id
    try {
      const d = await getVaccine(id)
      if (latestDetailId.current === id) setDetail(d)
    } catch {
      if (latestDetailId.current === id) setDetailError(true)
    } finally {
      if (latestDetailId.current === id) setDetailLoading(false)
    }
  }

  function toggleExpand(id: number) {
    if (expandedId === id) {
      setExpandedId(null)
      setDetail(null)
      return
    }
    // Inputs are shared between panels: never carry a half-typed value over to another vaccine.
    setDoseNumber('')
    setDaysAfter('')
    setSelectedDiseaseId('')
    setActionError('')
    setDoseError('')
    setDaysError('')
    setDiseaseError('')
    setNotice('')
    setExpandedId(id)
    void loadDetail(id)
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
      setNotice(`Đã tạo vắc xin ${newName.trim()}.`)
      setNewName('')
      setShowCreate(false)
      load()
      setTimeout(() => createBtnRef.current?.focus(), 0)
    } catch (err: unknown) {
      setCreateError(apiErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  async function handleDeactivate(target: VaccineResponse) {
    setActionBusy(true)
    setActionError('')
    try {
      await deactivateVaccine(target.id)
      setDeactivateTarget(null)
      await refreshDetail(target.id)
      setNotice(`Đã ngừng cung cấp vắc xin ${target.name}.`)
      // The "deactivate" button disappears: continue from the vaccine's own heading.
      setTimeout(() => document.getElementById(`vc-head-${target.id}`)?.focus(), 0)
    } catch (err: unknown) {
      setActionError(apiErrorMessage(err))
      setDeactivateTarget(null)
    } finally {
      setActionBusy(false)
    }
  }

  async function handleAddDose(id: number) {
    setDoseError('')
    setDaysError('')
    const n = Number(doseNumber)
    if (!doseNumber.trim()) {
      setDoseError('Nhập số mũi, ví dụ 2.')
      doseRef.current?.focus()
      return
    }
    if (!isPositiveInt(doseNumber)) {
      setDoseError('Số mũi phải là số nguyên dương, ví dụ 2.')
      doseRef.current?.focus()
      return
    }
    if (daysAfter && !isNonNegativeInt(daysAfter)) {
      setDaysError('Số ngày phải là số nguyên không âm, ví dụ 30.')
      document.getElementById(`vc-days-${id}`)?.focus()
      return
    }
    setActionBusy(true)
    setActionError('')
    try {
      await addDoseSchedule(id, { doseNumber: n, daysAfterPrevious: daysAfter ? Number(daysAfter) : null })
      setDoseNumber('')
      setDaysAfter('')
      await refreshDetail(id)
      setNotice(`Đã thêm mũi ${n} vào phác đồ.`)
      doseRef.current?.focus()
    } catch (err: unknown) {
      setActionError(apiErrorMessage(err))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleAssignDisease(id: number) {
    const diseaseId = Number(selectedDiseaseId)
    if (!diseaseId) {
      setDiseaseError('Chọn bệnh cần gán.')
      document.getElementById(`vc-disease-${id}`)?.focus()
      return
    }
    setDiseaseError('')
    setActionBusy(true)
    setActionError('')
    try {
      await assignDisease(id, diseaseId)
      setSelectedDiseaseId('')
      await refreshDetail(id)
      setNotice('Đã gán bệnh phòng ngừa cho vắc xin.')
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
          <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Danh mục vắc xin</h1>
          <p className="mt-1 text-base text-gray-500">Quản lý vắc xin, phác đồ tiêm và bệnh được phòng ngừa.</p>
        </div>
        <button
          ref={createBtnRef}
          type="button"
          onClick={() => { setShowCreate((s) => !s); setNotice('') }}
          aria-expanded={showCreate}
          aria-controls="vc-create"
          className={primaryBtn}
        >
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
          Tạo vắc xin
        </button>
      </div>

      <p
        role="status"
        className={notice ? 'mt-5 flex items-start gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success' : 'sr-only'}
      >
        {notice && <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />}
        {notice}
      </p>

      {showCreate && (
        <form
          id="vc-create"
          onSubmit={(e) => { e.preventDefault(); void handleCreate() }}
          noValidate
          aria-labelledby="vc-create-title"
          className="mt-5 rounded-xl border border-gray-200 bg-white p-6"
        >
          <h2 id="vc-create-title" className="text-lg font-semibold text-gray-900">Tạo vắc xin mới</h2>
          <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
            <div>
              <label htmlFor="vc-name" className="block text-base font-medium text-gray-900">
                Tên vắc xin <span className="font-normal text-gray-700">(bắt buộc)</span>
              </label>
              <input
                id="vc-name"
                ref={nameRef}
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setCreateError('') }}
                aria-required="true"
                aria-describedby="vc-create-hint"
                autoComplete="off"
                className={control}
              />
            </div>
            <div>
              <label htmlFor="vc-category" className="block text-base font-medium text-gray-900">
                Nhóm đối tượng <span className="font-normal text-gray-700">(bắt buộc)</span>
              </label>
              <select
                id="vc-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as VaccineCategory)}
                className={control}
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
              </select>
            </div>
          </div>
          {createError && (
            <div className="mt-4">
              <ErrorBanner message={createError} />
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 pt-5">
            <p id="vc-create-hint" className="min-h-5 flex-1 text-sm text-gray-700">{!newName.trim() ? 'Nhập tên vắc xin để lưu.' : ''}</p>
            <button type="button" onClick={() => { setShowCreate(false); setCreateError(''); createBtnRef.current?.focus() }} className={`${secondaryBtn} min-h-12`}>
              Hủy
            </button>
            <button type="submit" disabled={!newName.trim() || creating} aria-describedby="vc-create-hint" className={primaryBtn}>
              {creating ? 'Đang tạo…' : 'Lưu vắc xin'}
            </button>
          </div>
        </form>
      )}

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải danh mục…" rows={3} />
        </div>
      )}

      {error && (
        <div className="mt-5">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !error && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-base">
            <caption className="sr-only">Danh mục vắc xin</caption>
            <thead className="bg-gray-50 text-sm text-gray-700">
              <tr>
                <th scope="col" className="px-6 py-3 font-semibold">Vắc xin</th>
                <th scope="col" className="px-4 py-3 font-semibold">Nhóm đối tượng</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Số mũi</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tình trạng</th>
                <th scope="col" className="px-6 py-3 text-right font-semibold">Chi tiết</th>
              </tr>
            </thead>
            {[...vaccines].sort((a, b) => Number(b.active) - Number(a.active)).map((v) => {
              const open = expandedId === v.id
              return (
                <tbody key={v.id} className="border-t border-gray-200">
                  <tr className={open ? 'bg-gray-50' : 'hover:bg-gray-50'}>
                    <th scope="row" className="px-6 py-3 text-lg font-semibold text-gray-900">{v.name}</th>
                    <td className="px-4 py-3 text-gray-700">{CATEGORY_LABEL[v.category]}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-900">{v.totalDoses}</td>
                    <td className="px-4 py-3"><StatusChip active={v.active} /></td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        id={`vc-head-${v.id}`}
                        onClick={() => toggleExpand(v.id)}
                        aria-expanded={open}
                        aria-controls={`vc-panel-${v.id}`}
                        aria-label={`Chi tiết ${v.name}`}
                        className={`${secondaryBtn} px-3`}
                      >
                        {open ? 'Thu gọn' : 'Xem'}
                        <ChevronDown size={18} strokeWidth={1.75} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={5} className="p-0">
                        <div id={`vc-panel-${v.id}`} className="border-t border-gray-200 bg-gray-50 p-6">
                    {detailLoading && <LoadingState label="Đang tải chi tiết…" rows={1} />}

                    {detailError && (
                      <ErrorBanner message="Không tải được chi tiết vắc xin." onRetry={() => void loadDetail(v.id)} />
                    )}

                    {detail && detail.id === v.id && (
                      <>
                        {notice && (
                          <p aria-hidden="true" className="mb-4 flex items-start gap-2 rounded-xl border border-success-line bg-success-soft px-4 py-3 text-base font-medium text-success">
                            <CheckCircle2 size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                            {notice}
                          </p>
                        )}
                        {actionError && (
                          <div className="mb-4">
                            <ErrorBanner message={actionError} />
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                        <div>
                        <h3 className="text-lg font-semibold text-gray-900">Phác đồ tiêm</h3>
                        {detail.doseSchedules.length === 0 ? (
                          <p className="mt-2 text-base text-gray-700">Chưa có mũi nào trong phác đồ.</p>
                        ) : (
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {detail.doseSchedules.map((s) => (
                              <li key={s.doseNumber} className="rounded-lg border border-gray-200 bg-gray-100 px-3 py-1 text-base text-gray-900">
                                Mũi {s.doseNumber}
                                {s.daysAfterPrevious ? ` · sau mũi trước ${s.daysAfterPrevious} ngày` : ''}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label htmlFor={`vc-dose-${v.id}`} className="block text-base font-medium text-gray-900">
                              Mũi số <span className="font-normal text-gray-700">(bắt buộc)</span>
                            </label>
                            <p id={`vc-dose-hint-${v.id}`} className="mt-0.5 text-sm text-gray-700">Số thứ tự mũi, ví dụ 2.</p>
                            <input
                              id={`vc-dose-${v.id}`}
                              ref={doseRef}
                              value={doseNumber}
                              onChange={(e) => { setDoseNumber(e.target.value); setDoseError('') }}
                              inputMode="numeric"
                              autoComplete="off"
                              aria-required="true"
                              aria-invalid={doseError ? true : undefined}
                              aria-describedby={`vc-dose-hint-${v.id}${doseError ? ` vc-dose-error-${v.id}` : ''}`}
                              className={control}
                            />
                            <FieldError id={`vc-dose-error-${v.id}`} message={doseError} />
                          </div>
                          <div>
                            <label htmlFor={`vc-days-${v.id}`} className="block text-base font-medium text-gray-900">
                              Cách mũi trước (ngày) <span className="font-normal text-gray-700">(tùy chọn)</span>
                            </label>
                            <p id={`vc-days-hint-${v.id}`} className="mt-0.5 text-sm text-gray-700">Bỏ trống nếu là mũi 1.</p>
                            <input
                              id={`vc-days-${v.id}`}
                              value={daysAfter}
                              onChange={(e) => { setDaysAfter(e.target.value); setDaysError('') }}
                              inputMode="numeric"
                              autoComplete="off"
                              aria-invalid={daysError ? true : undefined}
                              aria-describedby={`vc-days-hint-${v.id}${daysError ? ` vc-days-error-${v.id}` : ''}`}
                              className={control}
                            />
                            <FieldError id={`vc-days-error-${v.id}`} message={daysError} />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddDose(v.id)}
                          aria-disabled={actionBusy}
                          className={`${secondaryBtn} mt-3 w-full sm:w-auto`}
                        >
                          <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                          Thêm mũi vào phác đồ
                        </button>

                        </div>
                        <div>
                        <h3 className="text-lg font-semibold text-gray-900">Bệnh được phòng ngừa</h3>
                        {detail.diseases.length === 0 ? (
                          <p className="mt-2 text-base text-gray-700">Chưa gán bệnh nào.</p>
                        ) : (
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {detail.diseases.map((d) => (
                              <li key={d.id} className="rounded-lg border border-info-line bg-info-soft px-3 py-1 text-base text-info">
                                {d.name}
                              </li>
                            ))}
                          </ul>
                        )}
                        {diseasesMissing ? (
                          <p className="mt-3 flex items-start gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-700">
                            <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
                            Danh mục bệnh chưa được hệ thống hỗ trợ nên chưa gán được bệnh.
                          </p>
                        ) : (
                          <div className="mt-3">
                            <label htmlFor={`vc-disease-${v.id}`} className="block text-base font-medium text-gray-900">Gán thêm bệnh</label>
                            <select
                              id={`vc-disease-${v.id}`}
                              value={selectedDiseaseId}
                              onChange={(e) => { setSelectedDiseaseId(e.target.value); setDiseaseError('') }}
                              aria-invalid={diseaseError ? true : undefined}
                              aria-describedby={diseaseError ? `vc-disease-error-${v.id}` : undefined}
                              className={control}
                            >
                              <option value="">Chọn bệnh…</option>
                              {diseases.filter((d) => !detail.diseases.some((dd) => dd.id === d.id)).map((d) => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                              ))}
                            </select>
                            <FieldError id={`vc-disease-error-${v.id}`} message={diseaseError} />
                            {diseasesLoadFailed && (
                              <p className="mt-2 text-sm text-gray-700">Không tải được danh sách bệnh để gán. Tải lại trang để thử lại.</p>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAssignDisease(v.id)}
                              aria-disabled={actionBusy}
                              className={`${secondaryBtn} mt-3 w-full sm:w-auto`}
                            >
                              <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                              Gán bệnh
                            </button>
                          </div>
                        )}

                        </div>
                        </div>

                        <VaccineContentForm
                          key={`${detail.id}-${detail.updatedAt}`}
                          vaccine={detail}
                          manufacturers={manufacturers}
                          onSaved={(msg) => { void refreshDetail(detail.id).then(() => setNotice(msg)) }}
                        />

                        {detail.active && (
                          <div className="mt-8 border-t border-gray-200 pt-4">
                            <button
                              type="button"
                              onClick={(e) => { setDeactivateOpener(e.currentTarget); setDeactivateTarget(detail) }}
                              disabled={actionBusy}
                              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-danger px-4 text-base font-semibold text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                            >
                              Ngừng cung cấp vắc xin này
                            </button>
                          </div>
                        )}
                      </>
                    )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              )
            })}
          </table>
          {vaccines.length === 0 && (
            <div className="p-6">
              <EmptyState title="Chưa có vắc xin nào trong danh mục." hint="Bấm “Tạo vắc xin” để thêm vắc xin đầu tiên." />
            </div>
          )}
        </div>
      )}

      {deactivateTarget && (
        <Modal
          labelledBy="deact-title"
          describedBy="deact-desc"
          onClose={() => { if (!actionBusy) setDeactivateTarget(null) }}
          returnFocusTo={deactivateOpener}
        >
          <h2 id="deact-title" className="flex items-center gap-2 text-xl font-semibold text-danger">
            <TriangleAlert size={22} strokeWidth={1.75} aria-hidden="true" />
            Ngừng cung cấp {deactivateTarget.name}?
          </h2>
          <p id="deact-desc" className="mt-2 text-base text-gray-700">
            Vắc xin này sẽ không còn xuất hiện trong danh sách đặt lịch của công dân. Giao diện này chưa có nút cung cấp lại, nên{' '}
            <strong className="font-semibold text-gray-900">chưa thể hoàn tác</strong>.
          </p>
          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => { if (!actionBusy) setDeactivateTarget(null) }}
              className={`${secondaryBtn} min-h-12 w-full`}
            >
              Không, giữ nguyên
            </button>
            <button
              type="button"
              onClick={() => { if (!actionBusy) void handleDeactivate(deactivateTarget) }}
              aria-disabled={actionBusy}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-danger px-5 text-base font-semibold text-white hover:opacity-90 aria-disabled:cursor-not-allowed aria-disabled:opacity-80"
            >
              {actionBusy ? 'Đang xử lý…' : 'Xác nhận ngừng cung cấp'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
