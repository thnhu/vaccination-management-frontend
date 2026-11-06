import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllFacilities, type FacilityResponse } from '@/lib/api/facilities'
import { getAllVaccines } from '@/lib/api/vaccines'
import { getAllManufacturers, type ManufacturerResponse } from '@/lib/api/manufacturers'
import { getAllSuppliers, type SupplierResponse } from '@/lib/api/suppliers'
import { importBatch } from '@/lib/api/batches'
import type { VaccineSummary } from '@/lib/types/vaccine'
import { apiErrorMessage, isEndpointMissing } from '@/lib/utils/errorMessages'
import { isPositiveInt, todayLocal } from '@/lib/utils/validators'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

export default function BatchIntake() {
  const navigate = useNavigate()
  const [facilities, setFacilities] = useState<FacilityResponse[]>([])
  const [vaccines, setVaccines] = useState<VaccineSummary[]>([])
  const [manufacturers, setManufacturers] = useState<ManufacturerResponse[]>([])
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([])
  const [loading, setLoading] = useState(true)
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

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    Promise.all([getAllFacilities(), getAllVaccines()])
      .then(([f, v]) => {
        setFacilities(f.filter((x) => x.active))
        setVaccines(v.filter((x) => x.active))
      })
      .catch(() => setError('Không thể tải dữ liệu form. Vui lòng thử lại.'))
      .finally(() => setLoading(false))

    // Optional lists, loaded independently: a failure here only hides the pickers.
    getAllManufacturers()
      .then((m) => setManufacturers(m.filter((x) => x.active)))
      .catch((err) => { if (isEndpointMissing(err)) setCatalogMissing(true) })
    getAllSuppliers()
      .then((s) => setSuppliers(s.filter((x) => x.active)))
      .catch((err) => { if (isEndpointMissing(err)) setCatalogMissing(true) })
  }, [])

  const expiryBeforeMfg = !!manufacturedDate && !!expiryDate && expiryDate < manufacturedDate
  const mfgInFuture = !!manufacturedDate && manufacturedDate > todayLocal()
  const expiryPast = !!expiryDate && expiryDate < todayLocal()
  const priceInvalid = price !== '' && !(Number(price) >= 0)
  const canSubmit =
    facilityId && vaccineId && batchNumber.trim() && isPositiveInt(quantity) && expiryDate && receivedDate &&
    !expiryBeforeMfg && !mfgInFuture && !expiryPast && !priceInvalid

  async function handleSubmit() {
    if (!canSubmit) return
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
      setSuccess(true)
    } catch (err: unknown) {
      setError(apiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="max-w-md">
        <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-3xl text-white">✓</div>
          <h2 className="text-xl font-bold text-green-800">Đã nhập lô thành công</h2>
        </div>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => navigate('/admin/inventory')}
            className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Xem tồn kho
          </button>
          <button
            onClick={() => { setSuccess(false); setBatchNumber(''); setQuantity(''); setExpiryDate(''); setManufacturedDate('') }}
            className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Nhập lô khác
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900">Nhập lô vaccine</h1>
      <p className="mt-1 text-sm text-gray-500">Nhập lô mới vào cơ sở. NSX và NCC chọn từ danh mục.</p>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="mt-5 space-y-4">
          {/* Group 1: identity */}
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">1. Định danh lô</h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="batchintake-1" className="mb-1 block text-xs font-medium text-gray-500">Cơ sở</label>
                <select id="batchintake-1" value={facilityId} onChange={(e) => setFacilityId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm">
                  <option value="">Chọn cơ sở...</option>
                  {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="batchintake-2" className="mb-1 block text-xs font-medium text-gray-500">Vaccine</label>
                <select id="batchintake-2" value={vaccineId} onChange={(e) => setVaccineId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm">
                  <option value="">Chọn vaccine...</option>
                  {vaccines.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="batchintake-3" className="mb-1 block text-xs font-medium text-gray-500">Số lô</label>
                <input id="batchintake-3" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm" />
              </div>
            </div>
          </section>

          {/* Group 2: origin */}
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">2. Nguồn gốc</h2>
            {catalogMissing ? (
              <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                Danh mục nhà sản xuất / nhà cung cấp chưa được hệ thống hỗ trợ. Có thể bỏ qua — lô vẫn nhập được.
              </p>
            ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="batchintake-4" className="mb-1 block text-xs font-medium text-gray-500">Nhà sản xuất</label>
                <select id="batchintake-4" value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm">
                  <option value="">— Không rõ —</option>
                  {manufacturers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="batchintake-5" className="mb-1 block text-xs font-medium text-gray-500">Nhà cung cấp</label>
                <select id="batchintake-5" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm">
                  <option value="">— Không rõ —</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            )}
          </section>

          {/* Group 3: quantity/price */}
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">3. Số lượng & giá</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="batchintake-6" className="mb-1 block text-xs font-medium text-gray-500">Số lượng</label>
                <input id="batchintake-6" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm" />
              </div>
              <div>
                <label htmlFor="batchintake-7" className="mb-1 block text-xs font-medium text-gray-500">Giá / liều (tùy chọn)</label>
                <input id="batchintake-7" type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm" />
              </div>
            </div>
          </section>

          {/* Group 4: dates */}
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">4. Ngày tháng</h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="batchintake-8" className="mb-1 block text-xs font-medium text-gray-500">Ngày sản xuất</label>
                <input id="batchintake-8" type="date" value={manufacturedDate} onChange={(e) => setManufacturedDate(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label htmlFor="batchintake-9" className="mb-1 block text-xs font-medium text-gray-500">Hạn dùng</label>
                <input id="batchintake-9" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label htmlFor="batchintake-10" className="mb-1 block text-xs font-medium text-gray-500">Ngày nhận</label>
                <input id="batchintake-10" type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm" />
              </div>
            </div>
            {expiryBeforeMfg && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">Hạn dùng phải sau ngày sản xuất.</p>
            )}
            {mfgInFuture && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">Ngày sản xuất không được ở tương lai.</p>
            )}
            {expiryPast && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">Lô đã hết hạn, không thể nhập.</p>
            )}
            {priceInvalid && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">Giá không hợp lệ.</p>
            )}
            {quantity !== '' && !isPositiveInt(quantity) && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">Số lượng phải là số nguyên dương.</p>
            )}
          </section>

          {error && <ErrorBanner message={error} />}

          <button
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
            className="w-full rounded-xl bg-primary-600 py-3.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Đang nhập lô...' : 'Nhập lô vaccine'}
          </button>
        </div>
      )}
    </div>
  )
}
