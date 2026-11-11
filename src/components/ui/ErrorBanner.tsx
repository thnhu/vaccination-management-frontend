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
    <div role="alert" className={`flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 ${className}`}>
      <span className="flex items-start gap-2">
        <svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true" className="mt-0.5 shrink-0">
          <path d="M10 1.8 19 17.5H1L10 1.8Zm-.9 5.7v5h1.8v-5H9.1Zm0 6.4v1.8h1.8v-1.8H9.1Z" />
        </svg>
        <span>{message}</span>
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 font-semibold underline">
          Thử lại
        </button>
      )}
    </div>
  )
}
