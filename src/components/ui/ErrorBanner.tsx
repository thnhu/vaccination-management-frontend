import { TriangleAlert } from 'lucide-react'

/** Error message with icon + text (never colour alone); optional "Thử lại" with a 44px target. */
export default function ErrorBanner({
  message,
  onRetry,
  className = '',
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col gap-1 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-base text-danger sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${className}`}
    >
      <span className="flex items-start gap-2">
        <TriangleAlert size={20} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 shrink-0 items-center self-start rounded-lg px-3 font-semibold underline hover:bg-white/60 sm:self-auto"
        >
          Thử lại
        </button>
      )}
    </div>
  )
}
