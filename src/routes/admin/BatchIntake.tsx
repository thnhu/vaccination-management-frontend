import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Info } from 'lucide-react'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getAllVaccines } from '@/lib/api/vaccines'
import { getAllManufacturers, type ManufacturerResponse } from '@/lib/api/manufacturers'
import { getAllSuppliers, type SupplierResponse } from '@/lib/api/suppliers'
import { importBatch } from '@/lib/api/batches'
import type { VaccineSummary } from '@/lib/types/vaccine'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { apiErrorMessage, isEndpointMissing } from '@/lib/utils/errorMessages'
import { isPositiveInt, todayLocal } from '@/lib/utils/validators'
import ErrorBanner from '@/components/ui/ErrorBanner'
import FieldError from '@/components/ui/FieldError'
import LoadingState from '@/components/ui/LoadingState'

const control = 'mt-1.5 min-h-11 w-full rounded-lg border border-gray-400 bg-white px-4 text-base'
const card = 'rounded-xl border border-gray-200 bg-white p-4 lg:p-6'
const DATE_HINT = 'Định dạng ngày/tháng/năm, ví dụ 31/12/2027.'

interface FieldArgs {
  id: string
  describedBy: string | undefined
  invalid: boolean
}

/** Label above the control, optional hint, error right below it (DESIGN.md §6 Form). */
function Field({
  id, label, required, hint, error, echo, children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  /** Chosen date echoed as dd/mm/yyyy (the browser's own date box may show mm/dd/yyyy). */
  echo?: string
  children: (a: FieldArgs) => ReactNode
}) {
  const describedBy =
    [hint ? `${id}-hint` : '', echo ? `${id}-echo` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="block text-base font-medium text-gray-900">
        {label}{' '}
        <span className="font-normal text-gray-700">{required ? '(bắt buộc)' : '(tùy chọn)'}</span>
      </label>
      {hint && <p id={`${id}-hint`} className="mt-0.5 text-sm text-gray-700">{hint}</p>}
      {children({ id, describedBy, invalid: !!error })}
      {echo && (
        <p id={`${id}-echo`} className="mt-1 text-sm text-gray-700">
          Đã chọn: <span className="font-semibold text-gray-900">{formatDateVN(echo)}</span>
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}

const DIGITS = /^\d+$/
const MONEY = /^\d+(\.\d+)?$/

export default function BatchIntake() {
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [manufacturers, setManufacturers] = useState<ManufacturerResponse[]>([])
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  // BE gap C4: /manufacturers and /suppliers do not exist yet. They are optional on a batch, so a failed
  // load must not block the form. Remove this flag once the BE adds the controllers.
  const [catalogMissing, setCatalogMissing] = useState(false)

  const [facilityId, setFacilityId] = useState('')
  const [vaccineId, setVaccineId] = useState('')
  const [batchNumber, setBatchNumber] = useState('')
  const [quantity, setQuantity] = useState('')
  const [manufacturedDate, setManufacturedDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [receivedDate, setReceivedDate] = useState(todayLocal())
  const [manufacturerId, setManufacturerId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [price, setPrice] = useState('')

  // Required-field errors appear when leaving a field, or for all fields after a submit attempt.
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [showAll, setShowAll] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [success, setSuccess] = useState<{ vaccine: string; facility: string; batch: string; qty: string; expiry: string } | null>(null)

  const errorRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Nhập lô vắc xin – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    Promise.all([getAllFacilities(), getAllVaccines()])
      .then(([f, v]) => {
        setFacilities(f.filter((x) => x.active))
        setVaccines(v.filter((x) => x.active))
      })
      .catch(() => setLoadError('Không tải được dữ liệu cho biểu mẫu. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))

    // Optional lists, loaded independently: a failure here only hides the pickers.
    getAllManufacturers()
      .then((m) => setManufacturers(m.filter((x) => x.active)))
      .catch((err) => { if (isEndpointMissing(err)) setCatalogMissing(true) })
    getAllSuppliers()
      .then((s) => setSuppliers(s.filter((x) => x.active)))
      .catch((err) => { if (isEndpointMissing(err)) setCatalogMissing(true) })
  }, [reloadKey])

  useEffect(() => {
    if (success) successRef.current?.focus()
  }, [success])

  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }))
  const show = (k: string) => showAll || !!touched[k]

  const expiryBeforeMfg = !!manufacturedDate && !!expiryDate && expiryDate < manufacturedDate
  const mfgInFuture = !!manufacturedDate && manufacturedDate > todayLocal()
  const expiryPast = !!expiryDate && expiryDate < todayLocal()
  const priceInvalid = price !== '' && !MONEY.test(price)
  const qtyInvalid = quantity !== '' && !(DIGITS.test(quantity) && isPositiveInt(quantity))

  // One message per field, in page order; the first one gets focus on a failed submit.
  const errors: Record<string, string> = {
    'bi-facility': !facilityId && show('facility') ? 'Chọn cơ sở nhận lô.' : '',
    'bi-vaccine': !vaccineId && show('vaccine') ? 'Chọn loại vắc xin.' : '',
    'bi-batch': !batchNumber.trim() && show('batch') ? 'Nhập số lô, ghi đúng như trên nhãn lọ.' : '',
    'bi-qty': qtyInvalid
      ? 'Số lượng phải là số nguyên dương, ví dụ 500.'
      : !quantity && show('qty') ? 'Nhập số lượng liều.' : '',
    'bi-price': priceInvalid ? 'Giá phải là số không âm, ví dụ 250000.' : '',
    'bi-mfg': mfgInFuture ? 'Ngày sản xuất không được ở tương lai.' : '',
    'bi-expiry': expiryPast
      ? 'Lô đã hết hạn nên không thể nhập. Chọn ngày từ hôm nay trở đi.'
      : expiryBeforeMfg
      ? 'Hạn dùng phải sau ngày sản xuất.'
      : !expiryDate && show('expiry') ? 'Chọn hạn dùng của lô.' : '',
    'bi-received': !receivedDate && show('received') ? 'Chọn ngày nhận lô.' : '',
  }
  const canSubmit =
    !!facilityId && !!vaccineId && !!batchNumber.trim() && !qtyInvalid && isPositiveInt(quantity) && !!expiryDate && !!receivedDate &&
    !expiryBeforeMfg && !mfgInFuture && !expiryPast && !priceInvalid

  const missing: string[] = []
  if (!facilityId) missing.push('cơ sở')
  if (!vaccineId) missing.push('vắc xin')
  if (!batchNumber.trim()) missing.push('số lô')
  if (!quantity) missing.push('số lượng')
  if (!expiryDate) missing.push('hạn dùng')
  if (!receivedDate) missing.push('ngày nhận')

  async function handleSubmit() {
    if (!canSubmit) {
      // Show every problem and move focus to the first field that has one (in page order).
      setShowAll(true)
      const bad: [string, boolean][] = [
        ['bi-facility', !facilityId],
        ['bi-vaccine', !vaccineId],
        ['bi-batch', !batchNumber.trim()],
        ['bi-qty', !quantity || qtyInvalid],
        ['bi-price', priceInvalid],
        ['bi-mfg', mfgInFuture],
        ['bi-expiry', !expiryDate || expiryPast || expiryBeforeMfg],
        ['bi-received', !receivedDate],
      ]
      const first = bad.find(([, isBad]) => isBad)?.[0]
      if (first) setTimeout(() => document.getElementById(first)?.focus(), 0)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await importBatch(Number(facilityId), {
        vaccineId: Number(vaccineId),
        batchNumber: batchNumber.trim(),
        quantity: Number(quantity),
        expiryDate,
        receivedDate,
        manufacturedDate: manufacturedDate || undefined,
        manufacturerId: manufacturerId ? Number(manufacturerId) : undefined,
        supplierId: supplierId ? Number(supplierId) : undefined,
        price: price ? Number(price) : undefined,
      })
      setSuccess({
        vaccine: vaccines.find((v) => String(v.id) === vaccineId)?.name ?? '',
        facility: facilities.find((f) => String(f.id) === facilityId)?.name ?? '',
        batch: batchNumber.trim(),
        qty: quantity,
        expiry: expiryDate,
      })
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
      // Focus directly (an identical repeated error would not change state, so an effect would not re-run).
      setTimeout(() => errorRef.current?.focus(), 0)
    } finally {
      setSubmitting(false)
    }
  }

  function startAnother() {
    setSuccess(null)
    setBatchNumber('')
    setQuantity('')
    setExpiryDate('')
    setManufacturedDate('')
    setTouched({})
    setShowAll(false)
    // Lot number, quantity and dates were cleared; facility, vaccine, price and received date are kept.
    setTimeout(() => document.getElementById('bi-batch')?.focus(), 0)
  }

  if (success) {
    return (
      <div className="max-w-md">
        <div className="rounded-xl border border-success-line bg-success-soft p-6 text-center">
          <CheckCircle2 size={44} strokeWidth={1.75} className="mx-auto text-success" aria-hidden="true" />
          <h1 ref={successRef} tabIndex={-1} className="mt-3 text-2xl font-bold text-success focus:outline-none lg:text-3xl">
            Đã nhập lô thành công
          </h1>
        </div>

        <dl className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          {(
            [
              ['Vắc xin', success.vaccine],
              ['Số lô', success.batch],
              ['Cơ sở', success.facility],
              ['Số lượng', `${success.qty} liều`],
              ['Hạn dùng', formatDateVN(success.expiry)],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-sm text-gray-700">{label}</dt>
              <dd className="text-lg font-semibold text-gray-900 sm:text-right">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            to="/admin/inventory"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700"
          >
            Xem tồn kho
          </Link>
          <button
            type="button"
            onClick={startAnother}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100"
          >
            Nhập lô khác
          </button>
          <p className="text-sm text-gray-700">
            “Nhập lô khác” xóa số lô, số lượng và ngày; giữ lại cơ sở, vắc xin, giá và ngày nhận.
          </p>
        </div>
      </div>
    )
  }

  const groupNo = (n: number) => (catalogMissing && n > 2 ? n - 1 : n)

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Nhập lô vắc xin</h1>
      <p className="mt-1 text-base text-gray-500">
        Thêm một lô mới vào tồn kho của cơ sở. Ô có ghi “bắt buộc” cần điền đủ mới nhập được.
      </p>

      {loading && (
        <div className="mt-5">
          <LoadingState label="Đang tải biểu mẫu…" rows={3} />
        </div>
      )}

      {loadError && (
        <div className="mt-5">
          <ErrorBanner message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {!loading && !loadError && (
        <form
          onSubmit={(e) => { e.preventDefault(); void handleSubmit() }}
          noValidate
          className="mt-5 space-y-5"
        >
          <fieldset className={card}>
            <legend className="px-1 text-lg font-semibold text-gray-900">1. Định danh lô</legend>
            <div className="mt-2 space-y-5">
              <Field id="bi-facility" label="Cơ sở" required error={errors['bi-facility']}>
                {(a) => (
                  <select
                    id={a.id}
                    value={facilityId}
                    onChange={(e) => setFacilityId(e.target.value)}
                    onBlur={() => touch('facility')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    className={control}
                  >
                    <option value="">Chọn cơ sở…</option>
                    {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                )}
              </Field>
              <Field id="bi-vaccine" label="Vắc xin" required error={errors['bi-vaccine']}>
                {(a) => (
                  <select
                    id={a.id}
                    value={vaccineId}
                    onChange={(e) => setVaccineId(e.target.value)}
                    onBlur={() => touch('vaccine')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    className={control}
                  >
                    <option value="">Chọn vắc xin…</option>
                    {vaccines.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                )}
              </Field>
              <Field id="bi-batch" label="Số lô" required hint="Ghi đúng như trên nhãn lọ vắc xin." error={errors['bi-batch']}>
                {(a) => (
                  <input
                    id={a.id}
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    onBlur={() => touch('batch')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    autoComplete="off"
                    className={`${control} tabular-nums`}
                  />
                )}
              </Field>
            </div>
            {catalogMissing && (
              <p className="mt-5 flex items-start gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-700">
                <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
                Nhà sản xuất và nhà cung cấp chưa chọn được vì hệ thống chưa hỗ trợ. Lô vẫn nhập bình thường.
              </p>
            )}
          </fieldset>

          {!catalogMissing && (
            <fieldset className={card}>
              <legend className="px-1 text-lg font-semibold text-gray-900">2. Nguồn gốc</legend>
              <div className="mt-2 space-y-5">
                <Field id="bi-manufacturer" label="Nhà sản xuất">
                  {(a) => (
                    <select id={a.id} value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)} className={control}>
                      <option value="">Không rõ</option>
                      {manufacturers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  )}
                </Field>
                <Field id="bi-supplier" label="Nhà cung cấp">
                  {(a) => (
                    <select id={a.id} value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={control}>
                      <option value="">Không rõ</option>
                      {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  )}
                </Field>
              </div>
            </fieldset>
          )}

          <fieldset className={card}>
            <legend className="px-1 text-lg font-semibold text-gray-900">{groupNo(3)}. Số lượng và giá</legend>
            <div className="mt-2 space-y-5">
              <Field id="bi-qty" label="Số lượng (liều)" required error={errors['bi-qty']}>
                {(a) => (
                  <input
                    id={a.id}
                    type="text"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    onBlur={() => touch('qty')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    autoComplete="off"
                    className={control}
                  />
                )}
              </Field>
              <Field id="bi-price" label="Giá mỗi liều (đồng)" error={errors['bi-price']}>
                {(a) => (
                  <input
                    id={a.id}
                    type="text"
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    autoComplete="off"
                    className={control}
                  />
                )}
              </Field>
            </div>
          </fieldset>

          <fieldset className={card}>
            <legend className="px-1 text-lg font-semibold text-gray-900">{groupNo(4)}. Ngày tháng</legend>
            <div className="mt-2 space-y-5">
              <Field id="bi-mfg" label="Ngày sản xuất" hint={DATE_HINT} echo={manufacturedDate} error={errors['bi-mfg']}>
                {(a) => (
                  <input
                    id={a.id}
                    type="date"
                    lang="vi"
                    max={todayLocal()}
                    value={manufacturedDate}
                    onChange={(e) => setManufacturedDate(e.target.value)}
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    className={control}
                  />
                )}
              </Field>
              <Field id="bi-expiry" label="Hạn dùng" required hint={DATE_HINT} echo={expiryDate} error={errors['bi-expiry']}>
                {(a) => (
                  <input
                    id={a.id}
                    type="date"
                    lang="vi"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    onBlur={() => touch('expiry')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    className={control}
                  />
                )}
              </Field>
              <Field id="bi-received" label="Ngày nhận" required hint={DATE_HINT} echo={receivedDate} error={errors['bi-received']}>
                {(a) => (
                  <input
                    id={a.id}
                    type="date"
                    lang="vi"
                    value={receivedDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    onBlur={() => touch('received')}
                    aria-required="true"
                    aria-describedby={a.describedBy}
                    aria-invalid={a.invalid || undefined}
                    className={control}
                  />
                )}
              </Field>
            </div>
          </fieldset>

          {error && (
            <div ref={errorRef} tabIndex={-1} className="focus:outline-none">
              <ErrorBanner message={error} />
            </div>
          )}

          <div>
            <button
              type="submit"
              aria-disabled={submitting}
              aria-describedby="bi-submit-hint"
              className={`inline-flex min-h-12 w-full items-center justify-center rounded-lg px-5 text-base font-semibold ${
                !canSubmit || submitting
                  ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {submitting ? 'Đang nhập lô…' : 'Nhập lô vắc xin'}
            </button>
            <p id="bi-submit-hint" role="status" className="mt-2 min-h-5 text-sm text-gray-700">
              {!canSubmit && !submitting
                ? missing.length > 0
                  ? `Còn thiếu: ${missing.join(', ')}. Bấm nút để xem ô cần sửa.`
                  : 'Sửa các ô đang báo lỗi để tiếp tục.'
                : ''}
            </p>
          </div>
        </form>
      )}
    </div>
  )
}
