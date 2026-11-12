import { useState } from 'react'
import { Save } from 'lucide-react'
import { updateVaccine, type UpdateVaccineData } from '@/lib/api/vaccines'
import type { ManufacturerResponse } from '@/lib/api/manufacturers'
import type { VaccineResponse } from '@/lib/types/vaccine'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import { isNonNegativeInt } from '@/lib/utils/validators'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'

const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
const area = 'mt-1.5 w-full rounded-lg border border-gray-400 bg-white px-4 py-2.5 text-base'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 aria-disabled:cursor-not-allowed aria-disabled:opacity-60'

const MAX_AGE_MONTHS = 1500

/** Free-text content fields: BE column limits (UpdateVaccineRequest). */
const TEXT_FIELDS = [
  { key: 'description', label: 'Mô tả', max: 1000, rows: 3 },
  { key: 'route', label: 'Đường tiêm', max: 100, rows: 1, hint: 'Ví dụ: Tiêm bắp' },
  { key: 'contraindications', label: 'Chống chỉ định', max: 1000, rows: 3 },
  { key: 'precautions', label: 'Thận trọng khi sử dụng', max: 1000, rows: 3 },
  { key: 'interactions', label: 'Tương tác thuốc', max: 2000, rows: 3 },
  { key: 'sideEffects', label: 'Tác dụng không mong muốn', max: 1000, rows: 3 },
  { key: 'storage', label: 'Bảo quản', max: 200, rows: 2 },
  { key: 'scheduleNotes', label: 'Phác đồ theo nhóm tuổi', max: 2000, rows: 4, hint: 'Chỉ để hiển thị cho công dân; đặt lịch dùng phác đồ ở bên trên.' },
] as const

type TextKey = (typeof TEXT_FIELDS)[number]['key']

/**
 * Admin form for the public-facing content of a vaccine (shown on /vaccines/:id).
 * `manufacturers`: null = not loaded (older BE without GET /manufacturers, C4, or failed) → the field is hidden.
 * Note the BE cannot clear the manufacturer or the age range once set (null = unchanged).
 */
export default function VaccineContentForm({
  vaccine,
  manufacturers,
  onSaved,
}: {
  vaccine: VaccineResponse
  manufacturers: ManufacturerResponse[] | null
  onSaved: (message: string) => void
}) {
  const [manufacturerId, setManufacturerId] = useState(vaccine.manufacturerId ? String(vaccine.manufacturerId) : '')
  const [minAge, setMinAge] = useState(vaccine.minAgeMonths != null ? String(vaccine.minAgeMonths) : '')
  const [maxAge, setMaxAge] = useState(vaccine.maxAgeMonths != null ? String(vaccine.maxAgeMonths) : '')
  const [text, setText] = useState<Record<TextKey, string>>(
    () => Object.fromEntries(TEXT_FIELDS.map((f) => [f.key, vaccine[f.key] ?? ''])) as Record<TextKey, string>,
  )
  const [ageError, setAgeError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const id = `vcf-${vaccine.id}`

  function validAge(v: string) {
    return v.trim() === '' || (isNonNegativeInt(v) && Number(v) <= MAX_AGE_MONTHS)
  }

  async function handleSave() {
    if (saving) return
    setSubmitError('')
    if (!validAge(minAge) || !validAge(maxAge)) {
      setAgeError(`Tuổi tính bằng tháng, số nguyên từ 0 đến ${MAX_AGE_MONTHS}.`)
      document.getElementById(`${id}-min`)?.focus()
      return
    }
    if (minAge.trim() && maxAge.trim() && Number(minAge) > Number(maxAge)) {
      setAgeError('Tuổi tối thiểu không được lớn hơn tuổi tối đa.')
      document.getElementById(`${id}-min`)?.focus()
      return
    }
    setAgeError('')

    const data: UpdateVaccineData = {}
    for (const f of TEXT_FIELDS) data[f.key] = text[f.key].trim() // '' clears the value on the BE
    if (manufacturerId) data.manufacturerId = Number(manufacturerId)
    if (minAge.trim()) data.minAgeMonths = Number(minAge)
    if (maxAge.trim()) data.maxAgeMonths = Number(maxAge)

    setSaving(true)
    try {
      await updateVaccine(vaccine.id, data)
      onSaved(`Đã lưu thông tin công khai của vắc xin ${vaccine.name}.`)
    } catch (err: unknown) {
      setSubmitError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={(e) => { e.preventDefault(); void handleSave() }}
      className="mt-8 border-t border-gray-200 pt-6"
    >
      <h3 id={`${id}-title`} className="text-lg font-semibold text-gray-900">Thông tin hiển thị cho công dân</h3>
      <p className="mt-1 text-base text-gray-700">
        Nội dung này hiện ở trang chi tiết vắc xin công khai. Để trống một ô và lưu sẽ xóa nội dung của ô đó.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
        {manufacturers && (
          <div>
            <label htmlFor={`${id}-mfr`} className="block text-base font-medium text-gray-900">Nhà sản xuất</label>
            <select id={`${id}-mfr`} value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)} className={control}>
              <option value="">{vaccine.manufacturerId ? 'Giữ nguyên' : 'Chưa chọn'}</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}{m.countryOfOrigin ? ` (${m.countryOfOrigin})` : ''}</option>
              ))}
            </select>
            {vaccine.manufacturerId && (
              <p className="mt-1 text-sm text-gray-700">Đã gán nhà sản xuất; chọn nhà sản xuất khác để đổi (chưa gỡ được).</p>
            )}
          </div>
        )}

        <fieldset aria-describedby={ageError ? `${id}-age-error` : `${id}-age-hint`}>
          <legend className="block text-base font-medium text-gray-900">Độ tuổi tiêm (tháng tuổi)</legend>
          <p id={`${id}-age-hint`} className="mt-0.5 text-sm text-gray-700">Ví dụ 2 đến 611 (tức 50 tuổi 11 tháng). Chưa gỡ được sau khi đã nhập.</p>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-min`} className="block text-sm text-gray-700">Từ</label>
              <input
                id={`${id}-min`}
                value={minAge}
                onChange={(e) => { setMinAge(e.target.value); setAgeError('') }}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={ageError ? true : undefined}
                className={control}
              />
            </div>
            <div>
              <label htmlFor={`${id}-max`} className="block text-sm text-gray-700">Đến</label>
              <input
                id={`${id}-max`}
                value={maxAge}
                onChange={(e) => { setMaxAge(e.target.value); setAgeError('') }}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={ageError ? true : undefined}
                className={control}
              />
            </div>
          </div>
          <FieldError id={`${id}-age-error`} message={ageError} />
        </fieldset>

        {TEXT_FIELDS.map((f) => {
          const value = text[f.key]
          const wide = f.rows > 1 || f.key === 'route'
          return (
            <div key={f.key} className={wide ? 'lg:col-span-2' : undefined}>
              <label htmlFor={`${id}-${f.key}`} className="block text-base font-medium text-gray-900">{f.label}</label>
              {'hint' in f && <p id={`${id}-${f.key}-hint`} className="mt-0.5 text-sm text-gray-700">{f.hint}</p>}
              {f.rows > 1 ? (
                <textarea
                  id={`${id}-${f.key}`}
                  value={value}
                  rows={f.rows}
                  maxLength={f.max}
                  onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))}
                  aria-describedby={'hint' in f ? `${id}-${f.key}-hint` : undefined}
                  className={area}
                />
              ) : (
                <input
                  id={`${id}-${f.key}`}
                  value={value}
                  maxLength={f.max}
                  onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))}
                  aria-describedby={'hint' in f ? `${id}-${f.key}-hint` : undefined}
                  autoComplete="off"
                  className={control}
                />
              )}
              <p className="mt-1 text-right text-sm tabular-nums text-gray-500" aria-hidden="true">{value.length}/{f.max}</p>
            </div>
          )
        })}
      </div>

      {submitError && <div className="mt-4"><ErrorBanner message={submitError} /></div>}

      <div className="mt-5 flex justify-end border-t border-gray-200 pt-5">
        <button type="submit" aria-disabled={saving} className={primaryBtn}>
          <Save size={20} strokeWidth={1.75} aria-hidden="true" />
          {saving ? 'Đang lưu…' : 'Lưu thông tin công khai'}
        </button>
      </div>
    </form>
  )
}
