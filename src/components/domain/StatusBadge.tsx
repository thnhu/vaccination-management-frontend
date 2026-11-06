import type { AppointmentStatus, VaccinationRecordStatus, BatchStatus } from '@/lib/types/enums'

type Status = AppointmentStatus | VaccinationRecordStatus | BatchStatus

const CONFIG: Record<string, { label: string; dot: string; pill: string }> = {
  SCHEDULED: { label: 'SCHEDULED', dot: 'bg-blue-500',   pill: 'bg-blue-100 text-blue-700 border-blue-200' },
  VACCINATED: { label: 'VACCINATED', dot: 'bg-green-500', pill: 'bg-green-100 text-green-700 border-green-200' },
  CANCELLED:  { label: 'CANCELLED',  dot: 'bg-gray-400',  pill: 'bg-gray-100 text-gray-600 border-gray-200' },
  NO_SHOW:    { label: 'NO_SHOW',    dot: 'bg-amber-500', pill: 'bg-amber-100 text-amber-700 border-amber-200' },
  VALID:      { label: 'VALID',      dot: 'bg-green-500', pill: 'bg-green-100 text-green-700 border-green-200' },
  INVALID:    { label: 'INVALID',    dot: 'bg-red-500',   pill: 'bg-red-100 text-red-600 border-red-200' },
  ACTIVE:     { label: 'ACTIVE',     dot: 'bg-green-500', pill: 'bg-green-100 text-green-700 border-green-200' },
  EXPIRED:    { label: 'EXPIRED',    dot: 'bg-amber-500', pill: 'bg-amber-100 text-amber-700 border-amber-200' },
  RECALLED:   { label: 'RECALLED',   dot: 'bg-red-500',   pill: 'bg-red-100 text-red-600 border-red-200' },
  DEPLETED:   { label: 'DEPLETED',   dot: 'bg-gray-400',  pill: 'bg-gray-100 text-gray-500 border-gray-200' },
}

interface Props {
  status: Status
  className?: string
}

export default function StatusBadge({ status, className = '' }: Props) {
  const cfg = CONFIG[status] ?? { label: status, dot: 'bg-gray-400', pill: 'bg-gray-100 text-gray-600 border-gray-200' }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${cfg.pill} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}
