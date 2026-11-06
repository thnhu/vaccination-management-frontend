import type { VaccinationReaction } from '@/lib/types/record'

const SEVERITY_CONFIG = {
  MILD:     { dot: 'bg-green-500',  badge: 'bg-green-100 text-green-700',  pill: 'border-gray-200 bg-white' },
  MODERATE: { dot: 'bg-amber-500',  badge: 'bg-amber-100 text-amber-700',  pill: 'border-gray-200 bg-white' },
  SEVERE:   { dot: 'bg-red-500',    badge: 'bg-red-100 text-red-700',      pill: 'border-red-400 bg-white'  },
}

interface Props {
  reaction: VaccinationReaction
}

export default function ReactionChip({ reaction }: Props) {
  const cfg = SEVERITY_CONFIG[reaction.severity] ?? SEVERITY_CONFIG.MILD
  const resolved = !!reaction.resolvedAt
  const isSevere = reaction.severity === 'SEVERE'

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${cfg.pill}`}>
      {isSevere && <span title="Phản ứng nặng — cần theo dõi">⚠️</span>}
      <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
      <span className={`font-medium ${isSevere ? 'text-red-700' : 'text-gray-800'}`}>
        {reaction.symptom}
      </span>
      <span className={`rounded px-1.5 py-0.5 text-xs font-semibold uppercase ${cfg.badge}`}>
        {reaction.severity}
      </span>
      {resolved ? (
        <span className="text-xs text-gray-400">✓ đã khỏi</span>
      ) : (
        <span className="text-xs italic text-gray-400">đang theo dõi</span>
      )}
    </span>
  )
}
