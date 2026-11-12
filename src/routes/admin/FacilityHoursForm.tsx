import { useState } from 'react'
import { Save } from 'lucide-react'
import { updateFacility, type FacilityResponse } from '@/lib/api/facilities'
import { apiErrorMessage } from '@/lib/utils/errorMessages'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'

const MAX_LENGTH = 100 // BE column limit (UpdateFacilityRequest.openingHours)
const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 aria-disabled:cursor-not-allowed aria-disabled:opacity-60'

/**
 * Opening hours of one facility, shown to the public on /facilities. Free text; an empty value
 * clears it. Mount with `key={facility.id}` so a half-typed value never carries over to another facility.
 */
export default function FacilityHoursForm({
  facility,
  onSaved,
}: {
  facility: FacilityResponse
  onSaved: (updated: FacilityResponse) => void
}) {
  const saved = facility.openingHours ?? ''
  const [value, setValue] = useState(saved)
  const [fieldError, setFieldError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const trimmed = value.trim()
  const unchanged = trimmed === saved.trim()

  async function handleSave() {
    if (saving || unchanged) return
    setNotice('')
    setSubmitError('')
    if (trimmed.length > MAX_LENGTH) {
      setFieldError(`Tối đa ${MAX_LENGTH} ký tự.`)
      document.getElementById('hours-input')?.focus()
      return
    }
    setFieldError('')
    setSaving(true)
    try {
      // '' clears the stored value on the BE (null would mean "unchanged").
      const updated = await updateFacility(facility.id, { openingHours: trimmed })
      onSaved(updated)
      setNotice(trimmed ? 'Đã lưu giờ mở cửa.' : 'Đã xóa giờ mở cửa.')
    } catch (err: unknown) {
      setSubmitError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      noValidate
      aria-labelledby="hours-title"
      onSubmit={(e) => { e.preventDefault(); void handleSave() }}
      className="mt-6 rounded-xl border border-gray-200 bg-white p-6"
    >
      <h2 id="hours-title" className="text-lg font-semibold text-gray-900">Giờ mở cửa</h2>
      <p className="mt-0.5 text-sm text-gray-700">Hiện cho công dân ở trang danh sách cơ sở và trang vắc xin. Để trống và lưu sẽ xóa.</p>

      <div className="mt-4 max-w-xl">
        <label htmlFor="hours-input" className="block text-base font-medium text-gray-900">Giờ mở cửa</label>
        <p id="hours-hint" className="mt-0.5 text-sm text-gray-700">Ví dụ: 7:30–17:00, thứ 2 – chủ nhật.</p>
        <input
          id="hours-input"
          value={value}
          onChange={(e) => { setValue(e.target.value); setFieldError(''); setNotice('') }}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={`hours-hint${fieldError ? ' hours-error' : ''}`}
          className={control}
        />
        <FieldError id="hours-error" message={fieldError} />
      </div>

      {submitError && <div className="mt-4"><ErrorBanner message={submitError} /></div>}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-4 border-t border-gray-200 pt-5">
        <p role="status" className="min-h-5 flex-1 text-sm font-medium text-success">{notice}</p>
        <button type="submit" aria-disabled={saving || unchanged} className={primaryBtn}>
          <Save size={20} strokeWidth={1.75} aria-hidden="true" />
          {saving ? 'Đang lưu…' : 'Lưu giờ mở cửa'}
        </button>
      </div>
    </form>
  )
}
