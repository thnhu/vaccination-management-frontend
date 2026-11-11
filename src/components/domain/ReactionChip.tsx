import { CheckCircle2, Eye, Info, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { VaccinationReaction } from '@/lib/types/record'
import type { ReactionSeverity } from '@/lib/types/enums'

// Severity = word + icon + colour. Never colour alone, never the raw enum.
const SEVERITY: Record<ReactionSeverity, { label: string; classes: string; Icon: LucideIcon }> = {
  MILD:     { label: 'Nhẹ',  classes: 'border-gray-200 bg-white text-gray-900',               Icon: Info },
  MODERATE: { label: 'Vừa',  classes: 'border-warning-line bg-warning-soft text-warning',     Icon: TriangleAlert },
  SEVERE:   { label: 'Nặng', classes: 'border-danger-line bg-danger-soft text-danger',        Icon: OctagonAlert },
}

export default function ReactionChip({ reaction }: { reaction: VaccinationReaction }) {
  const cfg = SEVERITY[reaction.severity] ?? SEVERITY.MILD
  const resolved = !!reaction.resolvedAt
  const SeverityIcon = cfg.Icon

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-sm ${cfg.classes}`}>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <SeverityIcon size={16} strokeWidth={1.75} aria-hidden="true" />
        {reaction.symptom}
      </span>
      <span className="whitespace-nowrap text-gray-700">Mức {cfg.label.toLowerCase()}</span>
      {resolved ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-success">
          <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" /> Đã khỏi
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-info">
          <Eye size={16} strokeWidth={1.75} aria-hidden="true" /> Đang theo dõi
        </span>
      )}
    </span>
  )
}
