import { CalendarCheck, CheckCircle2, Minus, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { AppointmentStatus, VaccinationRecordStatus, BatchStatus } from '@/lib/types/enums'

type Status = AppointmentStatus | VaccinationRecordStatus | BatchStatus
export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

// Every state = icon + text + colour (DESIGN.md §2): colour is never the only signal.
const TONE: Record<Tone, string> = {
  success: 'bg-success-soft text-success border-success-line',
  warning: 'bg-warning-soft text-warning border-warning-line',
  danger:  'bg-danger-soft text-danger border-danger-line',
  info:    'bg-info-soft text-info border-info-line',
  neutral: 'bg-neutral-soft text-neutral border-neutral-line',
}

const CONFIG: Record<string, { label: string; tone: Tone; Icon: LucideIcon }> = {
  SCHEDULED:  { label: 'Đã đặt lịch',     tone: 'info',    Icon: CalendarCheck },
  VACCINATED: { label: 'Đã tiêm',         tone: 'success', Icon: CheckCircle2 },
  CANCELLED:  { label: 'Đã hủy',          tone: 'neutral', Icon: Minus },
  NO_SHOW:    { label: 'Vắng mặt',        tone: 'neutral', Icon: Minus },
  VALID:      { label: 'Hợp lệ',          tone: 'success', Icon: CheckCircle2 },
  INVALID:    { label: 'Vô hiệu',         tone: 'danger',  Icon: TriangleAlert },
  ACTIVE:     { label: 'Đang hoạt động',  tone: 'success', Icon: CheckCircle2 },
  EXPIRED:    { label: 'Hết hạn',         tone: 'danger',  Icon: TriangleAlert },
  RECALLED:   { label: 'Đã thu hồi',      tone: 'danger',  Icon: TriangleAlert },
  DEPLETED:   { label: 'Đã hết',          tone: 'neutral', Icon: Minus },
}

/** Generic chip: icon + text + colour. Use this instead of hand-rolling badge classes. */
export function Badge({ label, tone, Icon, className = '' }: { label: string; tone: Tone; Icon: LucideIcon; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-sm font-medium ${TONE[tone]} ${className}`}>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  )
}

interface Props {
  status: Status
  className?: string
}

export default function StatusBadge({ status, className = '' }: Props) {
  const cfg = CONFIG[status] ?? { label: 'Không rõ', tone: 'neutral' as Tone, Icon: Minus }
  return <Badge label={cfg.label} tone={cfg.tone} Icon={cfg.Icon} className={className} />
}
