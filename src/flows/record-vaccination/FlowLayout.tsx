import type { ReactNode } from 'react'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { GENDER_LABEL, dobWithAge } from '@/lib/utils/citizenIdentity'
import { useRecordFlow } from './recordFlowStorage'
import FlowSteps from './FlowSteps'

/**
 * Desktop frame of the recording flow (DESIGN.md §10): step indicator on top, content on the left and,
 * when `panel` is set, a sticky summary of the appointment and chosen batch on the right so the
 * nurse never loses sight of who and what is being recorded.
 */
export default function FlowLayout({
  current, panel = false, children,
}: {
  current: 1 | 2 | 3
  panel?: boolean
  children: ReactNode
}) {
  const { appointment, selectedBatch } = useRecordFlow()
  return (
    <div>
      <div className="max-w-xl">
        <FlowSteps current={current} />
      </div>
      <div className={`mt-5 grid grid-cols-1 items-start gap-8 ${panel && appointment ? 'xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
        <div className="min-w-0">{children}</div>
        {panel && appointment && (
          <aside aria-label="Tóm tắt ca tiêm" className="rounded-xl border border-gray-200 bg-white p-5 xl:sticky xl:top-8">
            <h2 className="text-lg font-semibold text-gray-900">Ca tiêm đang ghi nhận</h2>
            <dl className="mt-3 space-y-3 text-base">
              {appointment.citizenName && <Row label="Người được tiêm" value={appointment.citizenName} strong />}
              {appointment.citizenDateOfBirth && <Row label="Ngày sinh" value={dobWithAge(appointment.citizenDateOfBirth)} />}
              {appointment.citizenGender && <Row label="Giới tính" value={GENDER_LABEL[appointment.citizenGender]} />}
              {appointment.citizenPhone && <Row label="Số điện thoại" value={appointment.citizenPhone} />}
              <Row label="Vắc xin" value={appointment.vaccineName} strong />
              <Row label="Lịch hẹn số" value={String(appointment.id)} />
              <Row label="Cơ sở" value={appointment.facilityName} />
              <Row label="Ngày hẹn" value={formatDateVN(appointment.preferredDate)} />
            </dl>
            <div className="mt-4 border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-700">Lô đã chọn</h3>
              {selectedBatch ? (
                <dl className="mt-2 space-y-3 text-base">
                  <Row label="Số lô" value={selectedBatch.batchNumber} strong />
                  <Row label="Hạn dùng" value={formatDateVN(selectedBatch.expiryDate)} />
                  <Row label="Còn lại" value={`${selectedBatch.remaining} liều`} />
                </dl>
              ) : (
                <p className="mt-2 text-base text-gray-700">Chưa chọn lô.</p>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <dt className="text-sm text-gray-700">{label}</dt>
      <dd className={strong ? 'text-lg font-semibold text-gray-900' : 'font-medium text-gray-900'}>{value}</dd>
    </div>
  )
}
