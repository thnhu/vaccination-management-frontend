export default function LoadingState({ label = 'Đang tải…', rows = 2 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite">
      <p className="mb-2 text-base text-gray-500">{label}</p>
      <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="h-5 w-2/5 rounded bg-gray-200" />
            <div className="h-4 w-3/5 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  )
}
