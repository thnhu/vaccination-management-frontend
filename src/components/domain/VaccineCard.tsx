import { Link } from 'react-router-dom'
import type { VaccineResponse, VaccineSummary } from '@/lib/types/vaccine'
import { CATEGORY } from '@/components/domain/vaccineCategory'
import { Badge } from '@/components/domain/StatusBadge'
import { describeSchedule } from '@/lib/utils/doseSchedule'

const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700'
const secondaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-gray-400 bg-white px-5 text-base font-semibold text-gray-700 hover:bg-gray-100'

/** Catalogue card (renders an <li>): target group, doses, diseases, schedule, then "details" and "book". */
export default function VaccineCard({ vaccine, detail }: { vaccine: VaccineSummary; detail?: VaccineResponse }) {
  const { label, Icon } = CATEGORY[vaccine.category]
  const schedule = detail ? describeSchedule(detail.doseSchedules) : []
  const diseaseNames = detail?.diseases.map((d) => d.name).join(', ')

  return (
    <li className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 lg:p-5">
      <h3 className="text-lg font-semibold text-gray-900">{vaccine.name}</h3>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge label={label} tone="info" Icon={Icon} />
        {vaccine.totalDoses > 0 && <span className="text-base text-gray-500">{vaccine.totalDoses} mũi</span>}
      </div>
      {diseaseNames && <p className="mt-3 text-base text-gray-700">Phòng bệnh: {diseaseNames}</p>}
      {schedule.length > 0 && (
        <ul className="mt-1 text-sm text-gray-500">
          {schedule.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link to={`/vaccines/${vaccine.id}`} aria-label={`Xem chi tiết ${vaccine.name}`} className={`${secondaryBtn} flex-1`}>
          Xem chi tiết
        </Link>
        <Link to={`/citizen/book?vaccineId=${vaccine.id}`} aria-label={`Đặt lịch tiêm ${vaccine.name}`} className={`${primaryBtn} flex-1`}>
          Đặt lịch
        </Link>
      </div>
    </li>
  )
}
